using System.Text.Json.Serialization;

namespace Myapp.Twins.Slack;

internal sealed record SlackHistoryReply(
    bool Ok,
    IReadOnlyList<SlackMessage> Messages,
    [property: JsonPropertyName("has_more")] bool HasMore,
    [property: JsonPropertyName("pin_count")] int PinCount
);
