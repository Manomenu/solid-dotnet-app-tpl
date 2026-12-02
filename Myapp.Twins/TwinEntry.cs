using Myapp.Twins.Api;

namespace Myapp.Twins;

internal static class TwinEntry
{
    private static Task Main(string[] args) => RunningTwin.RunUntilStoppedAsync(args);
}
