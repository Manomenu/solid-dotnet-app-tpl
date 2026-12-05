import { arg, type Blocks } from "./block.ts";
import { page } from "./page.ts";

export const notes: Blocks = {
    "add-note": {
        args: ["text"],
        does: "on /notes: type a note, send it with Enter and wait until the list shows it",
        run: async (stage, args) => {
            const text = arg(args, 0);
            await page["fill"]?.run(stage, ["New note", text]);
            await page["press"]?.run(stage, ["Enter"]);
            await page["see"]?.run(stage, [text]);
        },
    },
};
