import {
  type CanActivate,
  type ExecutionContext,
  Inject,
  Injectable,
} from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { createRemoteJWKSet, jwtVerify } from 'jose';
import { authConfig } from '../config.js';
import type { AccessToken } from './access-token.js';
import { BearerException } from './bearer.exception.js';
import { IS_PUBLIC } from './decorators.js';

// Global guard (APP_GUARD): every route needs a valid Faable Auth access token
// unless it is marked @Public().
@Injectable()
export class AuthGuard implements CanActivate {
  // The tenant's public keys. jose caches them and refetches when a token
  // arrives with a `kid` it has not seen (key rotation).
  private readonly jwks: ReturnType<typeof createRemoteJWKSet>;

  constructor(
    private readonly reflector: Reflector,
    @Inject(authConfig.KEY)
    private readonly config: ConfigType<typeof authConfig>,
  ) {
    this.jwks = createRemoteJWKSet(
      new URL(`${config.issuer}/.well-known/jwks.json`),
    );
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const request = context.switchToHttp().getRequest<Request>();
    const token = /^Bearer\s+(\S+)$/i.exec(
      request.headers.authorization ?? '',
    )?.[1];
    if (!token) throw BearerException.missingToken();

    try {
      const { payload } = await jwtVerify<AccessToken>(token, this.jwks, {
        issuer: this.config.issuer, // exact match, no trailing slash
        audience: this.config.audience, // also rejects tokens requested without an audience (aud = <issuer>/userinfo)
        algorithms: ['RS256'], // never trust the alg in the token header
      });
      request.user = payload; // exp and nbf are checked by jwtVerify
      return true;
    } catch {
      throw BearerException.invalidToken();
    }
  }
}
