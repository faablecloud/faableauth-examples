<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

// Every route here is prefixed with /api (see bootstrap/app.php).

Route::get('/public', fn () => [
    'message' => 'Public endpoint: no token needed.',
]);

Route::middleware('faable.auth')->group(function () {
    // Any valid access token for this API.
    Route::get('/private', function (Request $request) {
        $claims = $request->attributes->get('faable_claims');

        return [
            'message' => 'Private endpoint: your access token is valid.',
            'sub' => $claims['sub'] ?? null,
            'scope' => $claims['scope'] ?? null,
            'permissions' => $claims['permissions'] ?? null,
            'client_id' => $claims['client_id'] ?? null,
        ];
    });

    // Needs `read:orders` in the token's `scope` or `permissions`.
    Route::get('/orders', fn (Request $request) => [
        'orders' => [
            ['id' => 'ord_1001', 'item' => 'Notebook', 'quantity' => 2],
            ['id' => 'ord_1002', 'item' => 'Pen', 'quantity' => 10],
        ],
        'sub' => $request->attributes->get('faable_claims')['sub'] ?? null,
    ])->middleware('faable.scope:read:orders');
});
