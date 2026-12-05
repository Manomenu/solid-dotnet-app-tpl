import { mkdir } from "node:fs/promises";
import path from "node:path";

import { chromium } from "@playwright/test";

import { BLOCKS, GROUPS } from "./blocks/index.ts";
import { Mistake, parse, type Plan, usage } from "./parse.ts";

const DEFAULT_URL = "http://127.0.0.1:3300";
const SIZE = { width: 960, height: 600 };
const BEAT_MS = 700;
const STEP_TIMEOUT_MS = 5000;
const ROOT = path.resolve(import.meta.dirname, "../..");
const OUTPUT = path.join(ROOT, ".artifacts/record");

function help(): string {
    const blocks = GROUPS.map(
        (group) =>
            `  ${group.title}\n` +
            Object.entries(group.blocks)
                .map(([id, block]) => `    ${usage(id, block.args).padEnd(26)} ${block.does}`)
                .join("\n"),
    ).join("\n\n");
    return `usage: just record <name> [--url <address>] --<block> [arguments] --<block> [arguments] ...

Records the running app as a video for a page the owner reads (a PR proof, a recap).

The idea
  A recording is a row of blocks. A block is one thing a person does or sees on the page:
  open a path, type into a field, click a button, wait for a text. You pick the blocks that
  show exactly the interaction your change is about, in the order a person would do them,
  so every recording is made for its page and none is a fixed tour of the app.

  just record add-note --open /notes --fill "New note" "buy milk" --press Enter --see "buy milk" --shot after

Blocks
${blocks}

What you get
  .artifacts/record/<name>.webm           the video, ${SIZE.width}x${SIZE.height}, one short beat between blocks
  .artifacts/record/<name>-<label>.png    one screenshot per --shot
  A field, a button and a link are found by the name a person reads, the text exactly as on the screen.
  A click and a typed field get an orange ring, so the viewer sees where it happened.
  A block that fails (a text that never shows, a button that is not there) stops the recording
  and the command fails, saving what it got as <name>-failed.webm: fix the blocks or the app,
  never present that video.

Before recording
  The app must run: just tmux-dev start (web on ${DEFAULT_URL}), or pass --url for another address.
  The recording shows the data that is there: use texts of your own, and never real customer data.
  --see passes on a text already on the screen: wait for a text the page did not show before.

Before and after
  Record the same blocks twice: once on master (before), once on your branch (after), under two names.

Into the page
  Copy the files into media/ beside the page and show them with the page's block for recordings
  (media-pair in a PR proof). Say in one line that the recording is local, made with just record, not CI's.

A new block
  A block that any page can use goes to record/blocks/page.ts; a block that knows one feature
  (add-note) goes to that feature's file in record/blocks/, built from the page blocks, and a new
  file is listed in record/blocks/index.ts. A block has its arguments' names, one line of what it
  does (this help prints it) and what it does to the page. Add a block when two recordings would
  repeat the same row of blocks, or when no block can do the action yet.`;
}

async function answers(url: string): Promise<boolean> {
    try {
        await fetch(url, { signal: AbortSignal.timeout(3000) });
        return true;
    } catch {
        return false;
    }
}

function videoPath(name: string, failed: boolean): string {
    return path.join(OUTPUT, failed ? `${name}-failed.webm` : `${name}.webm`);
}

async function record(plan: Plan): Promise<string | null> {
    await mkdir(OUTPUT, { recursive: true });
    const browser = await chromium.launch();
    const context = await browser.newContext({ baseURL: plan.url, viewport: SIZE, recordVideo: { dir: OUTPUT, size: SIZE } });
    context.setDefaultTimeout(STEP_TIMEOUT_MS);
    const page = await context.newPage();
    const stage = {
        page,
        shot: async (label: string) => {
            await page.screenshot({ path: path.join(OUTPUT, `${plan.name}-${label}.png`) });
        },
    };
    let failure: string | null = null;
    for (const step of plan.steps) {
        try {
            await BLOCKS[step.block]?.run(stage, step.args);
            await page.waitForTimeout(BEAT_MS);
        } catch (error) {
            const reason = error instanceof Error ? (error.message.split("\n")[0] ?? "") : String(error);
            failure = `${[`--${step.block}`, ...step.args].join(" ")} failed: ${reason}`;
            break;
        }
    }
    const video = page.video();
    await context.close();
    await video?.saveAs(videoPath(plan.name, failure !== null));
    await video?.delete();
    await browser.close();
    return failure;
}

async function main(argv: readonly string[]): Promise<number> {
    if (argv.length === 0 || argv.includes("--help") || argv.includes("-h")) {
        console.log(help());
        return 0;
    }
    let plan: Plan;
    try {
        plan = parse(argv, BLOCKS, DEFAULT_URL);
    } catch (error) {
        if (!(error instanceof Mistake)) throw error;
        console.error(`${error.message}\n(just record --help explains the blocks)`);
        return 2;
    }
    if (!(await answers(plan.url))) {
        console.error(`Nothing answers at ${plan.url}: start the app with just tmux-dev start, or pass --url <address>`);
        return 2;
    }
    const failure = await record(plan);
    const video = path.relative(ROOT, videoPath(plan.name, failure !== null));
    if (failure !== null) {
        console.error(
            `${failure}\nThe video stops there (${video}; a good ${plan.name}.webm stays): fix the blocks or the app and record again.`,
        );
        return 1;
    }
    console.log(`${video} (${plan.steps.length} blocks); screenshots of --shot are beside it`);
    return 0;
}

process.exitCode = await main(process.argv.slice(2));
