import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import type { Response } from 'express';

// A 401/403 that also carries the `WWW-Authenticate` challenge (RFC 6750).
// Nest's UnauthorizedException and ForbiddenException set no headers, so the
// filter below adds it.
export class BearerException extends HttpException {
  constructor(
    status: HttpStatus.UNAUTHORIZED | HttpStatus.FORBIDDEN,
    readonly error: 'missing_token' | 'invalid_token' | 'insufficient_scope',
    readonly challenge: string,
  ) {
    super({ error }, status);
  }

  static missingToken() {
    return new BearerException(
      HttpStatus.UNAUTHORIZED,
      'missing_token',
      'Bearer',
    );
  }

  static invalidToken() {
    return new BearerException(
      HttpStatus.UNAUTHORIZED,
      'invalid_token',
      'Bearer error="invalid_token"',
    );
  }

  static insufficientScope(scopes: string[]) {
    return new BearerException(
      HttpStatus.FORBIDDEN,
      'insufficient_scope',
      `Bearer error="insufficient_scope", scope="${scopes.join(' ')}"`,
    );
  }
}

@Catch(BearerException)
export class BearerExceptionFilter implements ExceptionFilter<BearerException> {
  catch(exception: BearerException, host: ArgumentsHost) {
    host
      .switchToHttp()
      .getResponse<Response>()
      .status(exception.getStatus())
      .set('WWW-Authenticate', exception.challenge)
      .json({ error: exception.error });
  }
}
