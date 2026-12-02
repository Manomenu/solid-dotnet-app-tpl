using Myapp.Server.Notes;
using Myapp.Server.Sharing;
using Myapp.Server.Slack;
using Suwbackkit.Postgres;
using Suwbackkit.Server;

namespace Myapp.Server.Api;

internal static class ServerApp
{
    public static WebApplication Build(string[] args)
    {
        var builder = WebApplication.CreateBuilder(args);
        builder.AddServerDefaults();
        builder.Services.AddDatabase(builder.Configuration, migrateOnStart: !ServerDefaults.WritingOpenApiDocument);
        builder.Services.AddSingleton<NoteStore>();
        builder.Services.AddSlack();

        var app = builder.Build();
        app.MapServerDefaults();

        var api = app.MapGroup("/api");
        api.MapHealthStatus();
        api.MapNotes();
        api.MapSharing();
        return app;
    }
}
