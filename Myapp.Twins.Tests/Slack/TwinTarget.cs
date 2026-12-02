using Myapp.Twins.Api;
using Myapp.Twins.Slack;

namespace Myapp.Twins.Tests.Slack;

public sealed class TwinTarget : IAsyncDisposable
{
    private readonly RunningTwin twin;

    public TwinTarget()
    {
        twin = RunningTwin.Start(new SlackState("conformance-token").AddChannel("C0CONFORM", "conformance"));
        Target = new SlackTarget(twin.SlackBaseAddress, twin.Slack.Token, "C0CONFORM");
    }

    internal SlackTarget Target { get; }

    public ValueTask DisposeAsync() => twin.DisposeAsync();
}
