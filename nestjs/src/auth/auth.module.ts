import { Module } from '@nestjs/common';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { AuthGuard } from './auth.guard.js';
import { BearerExceptionFilter } from './bearer.exception.js';
import { ScopesGuard } from './scopes.guard.js';

// Global guards run in the order they are registered: authenticate, then authorize.
@Module({
  providers: [
    { provide: APP_GUARD, useClass: AuthGuard },
    { provide: APP_GUARD, useClass: ScopesGuard },
    { provide: APP_FILTER, useClass: BearerExceptionFilter },
  ],
})
export class AuthModule {}
