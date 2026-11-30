<?php

use App\Http\Middleware\EnsureFaableScope;
use App\Http\Middleware\VerifyFaableToken;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        api: __DIR__.'/../routes/api.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->alias([
            'faable.auth' => VerifyFaableToken::class,   // 401 without a valid access token
            'faable.scope' => EnsureFaableScope::class,  // 403 without the scope, e.g. faable.scope:read:orders
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->shouldRenderJsonWhen(
            fn (Request $request) => $request->is('api/*') || $request->expectsJson(),
        );
    })->create();
