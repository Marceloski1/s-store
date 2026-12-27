#:sdk Aspire.AppHost.Sdk@13.6.5
#:property AspireUseCliBundle=true
#:property UserSecretsId=s-store-apphost
#:package Aspire.Hosting.JavaScript@13.6.5
#:package Aspire.Hosting.PostgreSQL@13.6.5
#:package Aspire.Hosting.Redis@13.6.5
#:package YamlDotNet@18.1.2

using Aspire.Hosting.ApplicationModel;

var builder = DistributedApplication.CreateBuilder(args);

var postgres = builder.AddPostgres("postgres", port: 5434)
    .WithImage("postgres", "18-alpine")
    .WithImagePullPolicy(ImagePullPolicy.Never)
    .WithDataVolume()
    .WithPgAdmin(admin => admin
        .WithImage("dpage/pgadmin4", "latest")
        .WithImagePullPolicy(ImagePullPolicy.Never)
        .WithHostPort(5050));

var database = postgres.AddDatabase("store", "s_store_dev");

var redis = builder.AddRedis("redis")
    .WithImage("redis", "8-alpine")
    .WithImagePullPolicy(ImagePullPolicy.Missing);

const string backend = "apps/s-store-backend";
var migrations = builder.AddExecutable("migrations", "uv", backend,
        "run", "--frozen", "alembic", "upgrade", "head")
    .WithEnvironment("APP_ENV", "development")
    .WithEnvironment("DATABASE_URL", database.Resource.UriExpression)
    .WaitFor(database);

var ready = migrations;
if (builder.ExecutionContext.IsRunMode)
{
    var adminPassword = builder.AddParameter("seed-admin-password", new GenerateParameterDefault(), secret: true, persist: true);
    var ownerPassword = builder.AddParameter("seed-owner-password", new GenerateParameterDefault(), secret: true, persist: true);
    ready = builder.AddExecutable("seed", "uv", backend, "run", "--frozen", "seed-dev")
        .WithEnvironment("APP_ENV", "development")
        .WithEnvironment("DATABASE_URL", database.Resource.UriExpression)
        .WithEnvironment("SEED_ADMIN_PASSWORD", adminPassword)
        .WithEnvironment("SEED_OWNER_PASSWORD", ownerPassword)
        .WaitForCompletion(migrations);
}

var api = builder.AddExecutable("api", "uv", backend,
        "run", "--frozen", "uvicorn", "s_store_backend.asgi:app", "--reload", "--reload-dir", "src")
    .WithEnvironment("APP_ENV", "development")
    .WithEnvironment("DATABASE_URL", database.Resource.UriExpression)
    .WithEnvironment("REDIS_URL", redis.Resource.UriExpression)
    .WithHttpEndpoint(port: 8000, env: "UVICORN_PORT", isProxied: false)
    .WithHttpHealthCheck("/catalog/facets")
    .WaitForCompletion(ready);

const int webPort = 4322;
builder.AddJavaScriptApp("web", "apps/web")
    .WithPnpm(install: true, installArgs: ["--frozen-lockfile"])
    .WithRunScript("dev", ["--host", "127.0.0.1", "--port", webPort.ToString()])
    // Astro 7 uses this flag for the server process itself. Keep it under Aspire even in agent terminals.
    .WithEnvironment("ASTRO_DEV_BACKGROUND", "1")
    .WithEnvironment("API_URL", api.GetEndpoint("http"))
    .WithHttpEndpoint(port: webPort, isProxied: false)
    .WithHttpHealthCheck("/")
    .WaitFor(api);

builder.Build().Run();
