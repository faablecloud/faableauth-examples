<?php

namespace App\Http\Middleware;

use Closure;
use DomainException;
use Firebase\JWT\CachedKeySet;
use Firebase\JWT\JWT;
use GuzzleHttp\Client;
use GuzzleHttp\Psr7\HttpFactory;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;
use InvalidArgumentException;
use OutOfBoundsException;
use RuntimeException;
use stdClass;
use Symfony\Component\Cache\Adapter\Psr16Adapter;
use Symfony\Component\HttpFoundation\Response;
use UnexpectedValueException;

/**
 * `faable.auth`: 401 unless the request carries a valid Faable Auth access token for this API.
 *
 * Checks the RS256 signature against the tenant's JWKS, `exp`/`nbf`, and then `iss` and `aud`
 * (php-jwt does not check those two). The claims end up in $request->attributes['faable_claims'].
 */
class VerifyFaableToken
{
    public function handle(Request $request, Closure $next): Response
    {
        $token = $request->bearerToken();
        if (! $token) {
            return $this->unauthorized('missing_token', 'Bearer');
        }

        try {
            $claims = $this->verify($token);
        } catch (UnexpectedValueException|DomainException|InvalidArgumentException|OutOfBoundsException $e) {
            Log::debug('Rejected access token: '.$e->getMessage());

            return $this->unauthorized('invalid_token', 'Bearer error="invalid_token"');
        }

        $request->attributes->set('faable_claims', $claims);

        return $next($request);
    }

    /** @return array<string, mixed> */
    private function verify(string $token): array
    {
        $issuer = config('faable.issuer');
        $audience = config('faable.audience');
        if (! $issuer || ! $audience) {
            throw new RuntimeException('Set FAABLE_AUTH_DOMAIN and FAABLE_AUTH_AUDIENCE.');
        }

        // Signature (key picked by `kid`), `exp`, `nbf` and `iat`.
        $headers = new stdClass; // php-jwt only fills it when it is not null
        $payload = JWT::decode($token, $this->keySet(), $headers);

        // Never trust the alg in the token header: only RS256 is accepted.
        if ($headers->alg !== 'RS256') {
            throw new UnexpectedValueException('Unexpected algorithm');
        }

        // Exact issuer: https://<domain>, no trailing slash.
        if (($payload->iss ?? null) !== $issuer) {
            throw new UnexpectedValueException('Wrong issuer');
        }

        // `aud` may be a string or an array. Tokens requested without an audience
        // carry <issuer>/userinfo and are refused here.
        if (! in_array($audience, (array) ($payload->aud ?? []), true)) {
            throw new UnexpectedValueException('Wrong audience');
        }

        return json_decode(json_encode($payload), true);
    }

    /**
     * The tenant's public keys, cached in Laravel's cache (CACHE_STORE). An unknown `kid`
     * (key rotation) triggers a refetch, rate-limited to 10 per minute.
     */
    private function keySet(): CachedKeySet
    {
        return new CachedKeySet(
            config('faable.jwks_uri'),
            new Client(['timeout' => 5]),
            new HttpFactory,
            new Psr16Adapter(Cache::store()),
            expiresAfter: config('faable.jwks_cache_ttl'),
            rateLimit: true,
            defaultAlg: 'RS256',
        );
    }

    private function unauthorized(string $error, string $challenge): JsonResponse
    {
        return response()->json(['error' => $error], 401, ['WWW-Authenticate' => $challenge]);
    }
}
