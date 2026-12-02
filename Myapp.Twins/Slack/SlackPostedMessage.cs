namespace Myapp.Twins.Slack;

internal sealed record SlackPostedMessage(string ChannelId, SlackMessage Message);
