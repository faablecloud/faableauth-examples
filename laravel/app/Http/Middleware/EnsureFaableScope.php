<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * `faable.scope:<scope>`: 403 unless the token grants <scope> in `scope` or `permissions`.
 * Use it after `faable.auth`.
 *
 * Both claims are space-separated strings: split them, never substring-match
 * (`read:orders_archive` does not grant `read:orders`).
 */
class EnsureFaableScope
{
    public function handle(Request $request, Closure $next, string $required): Response
    {
        $claims = $request->attributes->get('faable_claims', []);
        $granted = [...$this->split($claims['scope'] ?? null), ...$this->split($claims['permissions'] ?? null)];

        if (! in_array($required, $granted, true)) {
            return response()->json(['error' => 'insufficient_scope'], 403, [
                'WWW-Authenticate' => "Bearer error=\"insufficient_scope\", scope=\"{$required}\"",
            ]);
        }

        return $next($request);
    }

    /** @return list<string> */
    private function split(mixed $claim): array
    {
        return is_string($claim) ? preg_split('/\s+/', $claim, -1, PREG_SPLIT_NO_EMPTY) : [];
    }
}
