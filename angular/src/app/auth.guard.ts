import { CanActivateFn } from '@angular/router';
import { inject } from '@angular/core';
import { AuthService } from './auth.service';

/**
 * Lets signed-in users through. Anyone else is sent to the hosted login and
 * brought back to the page they asked for after signing in.
 */
export const authGuard: CanActivateFn = async (_route, state) => {
  const auth = inject(AuthService);
  if (await auth.initialized) return true;

  void auth.signIn(state.url);
  return false;
};
