namespace Myapp.Server.Slack;

internal sealed record SlackReply(bool Ok, string? Error, string? Channel, string? Ts);
