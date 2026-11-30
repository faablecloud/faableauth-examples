import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { from, switchMap } from 'rxjs';
import { environment } from '../environments/environment';
import { AuthService } from './auth.service';

const apiOrigin = new URL(environment.API_URL).origin;

/**
 * Attaches `Authorization: Bearer <access token>` to requests sent to API_URL,
 * and only to those: the token never leaks to third-party hosts.
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  if (new URL(req.url, window.location.href).origin !== apiOrigin) {
    return next(req);
  }

  const auth = inject(AuthService);
  return from(auth.accessToken()).pipe(
    switchMap((token) =>
      next(token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req),
    ),
  );
};
