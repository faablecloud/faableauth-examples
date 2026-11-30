<?php

// FAABLE_AUTH_DOMAIN may come with or without protocol:
//   acme.auth.faable.link  -> https://acme.auth.faable.link
//   http://127.0.0.1:4010  -> http://127.0.0.1:4010
// The issuer is that URL with no trailing slash; tokens must carry it exactly in `iss`.
$domain = rtrim(trim((string) env('FAABLE_AUTH_DOMAIN', '')), '/');
$issuer = $domain === '' ? null
    : (preg_match('#^https?://#i', $domain) ? $domain : "https://{$domain}");

return [

    'issuer' => $issuer,

    // Your API's identifier in the dashboard. Tokens for any other audience are refused,
    // including tokens requested without an audience (aud = <issuer>/userinfo).
    'audience' => env('FAABLE_AUTH_AUDIENCE'),

    'jwks_uri' => $issuer ? "{$issuer}/.well-known/jwks.json" : null,

    // How long the tenant's public keys stay cached (seconds). A token with an unknown
    // `kid` (key rotation) triggers a refetch before then.
    'jwks_cache_ttl' => (int) env('FAABLE_AUTH_JWKS_CACHE_TTL', 3600),

];
