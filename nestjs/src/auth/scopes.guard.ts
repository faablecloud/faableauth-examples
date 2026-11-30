import {
  type CanActivate,
  type ExecutionContext,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { BearerException } from './bearer.exception.js';
import { REQUIRED_SCOPES } from './decorators.js';

// Global guard registered after AuthGuard: enforces @RequireScope().
// `scope` and `permissions` are space-separated strings: split them, never substring-match.
@Injectable()
export class ScopesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const required = this.reflector.getAllAndOverride<string[] | undefined>(
      REQUIRED_SCOPES,
      [context.getHandler(), context.getClass()],
    );
    if (!required?.length) return true;

    const user = context.switchToHttp().getRequest<Request>().user;
    const granted = new Set(
      `${user?.scope ?? ''} ${user?.permissions ?? ''}`.split(/\s+/),
    );
    if (!required.every((scope) => granted.has(scope))) {
      throw BearerException.insufficientScope(required);
    }
    return true;
  }
}
