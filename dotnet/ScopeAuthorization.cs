using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Authorization.Policy;

/// <summary>The token must grant <see cref="Scope"/> in its `scope` or `permissions` claim.</summary>
public sealed record ScopeRequirement(string Scope) : IAuthorizationRequirement;

/// <summary>
/// Faable Auth emits `scope` and `permissions` as space-separated strings. Split them and compare
/// whole values: `read:orders` must not match `read:orders_archive`.
/// </summary>
public sealed class ScopeHandler : AuthorizationHandler<ScopeRequirement>
{
    protected override Task HandleRequirementAsync(AuthorizationHandlerContext context, ScopeRequirement requirement)
    {
        var granted = context.User.Claims
            .Where(claim => claim.Type is "scope" or "permissions")
            .SelectMany(claim => claim.Value.Split((char[]?)null, StringSplitOptions.RemoveEmptyEntries));

        if (granted.Contains(requirement.Scope, StringComparer.Ordinal))
        {
            context.Succeed(requirement);
        }
        return Task.CompletedTask;
    }
}

/// <summary>
/// JwtBearer answers 401 with `WWW-Authenticate: Bearer ...` by itself, but its 403 has no header.
/// This adds the RFC 6750 one when a scope requirement is what failed.
/// </summary>
public sealed class InsufficientScopeResultHandler : IAuthorizationMiddlewareResultHandler
{
    private readonly AuthorizationMiddlewareResultHandler _default = new();

    public async Task HandleAsync(RequestDelegate next, HttpContext context, AuthorizationPolicy policy, PolicyAuthorizationResult authorizeResult)
    {
        var missing = authorizeResult.Forbidden
            ? authorizeResult.AuthorizationFailure?.FailedRequirements.OfType<ScopeRequirement>().FirstOrDefault()
            : null;

        if (missing is null)
        {
            await _default.HandleAsync(next, context, policy, authorizeResult);
            return;
        }

        context.Response.StatusCode = StatusCodes.Status403Forbidden;
        context.Response.Headers.WWWAuthenticate = $"Bearer error=\"insufficient_scope\", scope=\"{missing.Scope}\"";
        await context.Response.WriteAsJsonAsync(new
        {
            error = "insufficient_scope",
            message = $"The access token does not grant {missing.Scope}",
        });
    }
}
