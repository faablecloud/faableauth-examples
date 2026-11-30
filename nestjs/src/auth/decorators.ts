import {
  type ExecutionContext,
  SetMetadata,
  createParamDecorator,
} from '@nestjs/common';
import type { Request } from 'express';
import type { AccessToken } from './access-token.js';

export const IS_PUBLIC = 'faable:public';
export const REQUIRED_SCOPES = 'faable:scopes';

// Opt a route (or a whole controller) out of the global AuthGuard.
export const Public = () => SetMetadata(IS_PUBLIC, true);

// The token must grant every listed scope, in `scope` or in `permissions`.
export const RequireScope = (...scopes: string[]) =>
  SetMetadata(REQUIRED_SCOPES, scopes);

// The verified access token claims: `@User() user: AccessToken`, or `@User('sub') sub: string`.
export const User = createParamDecorator(
  (claim: keyof AccessToken | undefined, ctx: ExecutionContext) => {
    const user = ctx.switchToHttp().getRequest<Request>().user;
    return claim ? user?.[claim] : user;
  },
);

declare module 'express' {
  interface Request {
    user?: AccessToken;
  }
}
