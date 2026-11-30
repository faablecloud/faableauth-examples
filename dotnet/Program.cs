// An ASP.NET Core minimal API protected by Faable Auth access tokens (JWT, RS256, JWKS).
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Authorization;
using Microsoft.IdentityModel.Tokens;

var builder = WebApplication.CreateBuilder(args);

var issuer = NormalizeDomain(builder.Configuration["FAABLE_AUTH_DOMAIN"]);
var audience = builder.Configuration["FAABLE_AUTH_AUDIENCE"];
if (string.IsNullOrEmpty(issuer) || string.IsNullOrEmpty(audience))
{
    throw new InvalidOperationException("Set FAABLE_AUTH_DOMAIN and FAABLE_AUTH_AUDIENCE (see .env.example)");
}
var port = builder.Configuration["PORT"] ?? "8000";
builder.WebHost.UseUrls($"http://0.0.0.0:{port}");

builder.Services
    .AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        // Discovery (<issuer>/.well-known/openid-configuration) gives the JWKS URL. Keys are
        // resolved by `kid`, cached, and refetched when an unknown `kid` shows up (key rotation).
        options.Authority = issuer;
        // Plain http is only allowed for a local issuer such as scripts/mock-issuer.mjs.
        options.RequireHttpsMetadata = issuer.StartsWith("https://", StringComparison.Ordinal);
        // Keep claim names as they are in the token (`sub`, `scope`, `permissions`), instead of
        // mapping them to long WS-Federation URIs.
        options.MapInboundClaims = false;
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidIssuer = issuer,
            ValidAudience = audience,
            ValidAlgorithms = [SecurityAlgorithms.RsaSha256],
            // The default tolerance is 5 minutes; keep it short.
            ClockSkew = TimeSpan.FromSeconds(30),
        };
    });

builder.Services.AddAuthorizationBuilder()
    .AddPolicy("read:orders", policy => policy
        .RequireAuthenticatedUser()
        .AddRequirements(new ScopeRequirement("read:orders")));
builder.Services.AddSingleton<IAuthorizationHandler, ScopeHandler>();
builder.Services.AddSingleton<IAuthorizationMiddlewareResultHandler, InsufficientScopeResultHandler>();

// Any origin may call the API with a bearer token; no cookies are involved.
builder.Services.AddCors(cors => cors.AddDefaultPolicy(policy => policy
    .AllowAnyOrigin()
    .WithMethods("GET")
    .WithHeaders("Authorization", "Content-Type")
    .WithExposedHeaders("WWW-Authenticate")));

var app = builder.Build();

app.UseCors();
app.UseAuthentication();
app.UseAuthorization();

app.MapGet("/api/public", () => new { message = "Public route: no token needed." });

app.MapGet("/api/private", (HttpContext http) => new
{
    message = "Private route: your access token is valid.",
    sub = http.User.FindFirst("sub")?.Value,
    scope = http.User.FindFirst("scope")?.Value,
    permissions = http.User.FindFirst("permissions")?.Value,
    client_id = http.User.FindFirst("client_id")?.Value,
}).RequireAuthorization();

app.MapGet("/api/orders", (HttpContext http) => new
{
    orders = new[]
    {
        new { id = "ord_1001", item = "Coffee beans", quantity = 2 },
        new { id = "ord_1002", item = "Grinder", quantity = 1 },
    },
    sub = http.User.FindFirst("sub")?.Value,
}).RequireAuthorization("read:orders");

app.Logger.LogInformation("Issuer {Issuer}, audience {Audience}", issuer, audience);
app.Run();

// Accepts the tenant domain with or without protocol and returns the issuer:
// "acme.auth.faable.link" -> "https://acme.auth.faable.link"; "http://127.0.0.1:4010" stays as is.
static string NormalizeDomain(string? domain)
{
    domain = (domain ?? "").Trim().TrimEnd('/');
    if (domain.Length == 0) return "";
    return domain.StartsWith("http://", StringComparison.Ordinal) || domain.StartsWith("https://", StringComparison.Ordinal)
        ? domain
        : $"https://{domain}";
}
