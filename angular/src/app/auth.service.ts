import { Injectable, computed, signal } from '@angular/core';
import { createClient, type Session } from '@faable/auth-js';
import { environment } from '../environments/environment';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly auth = createClient({
    domain: environment.FAABLE_AUTH_DOMAIN,
    clientId: environment.FAABLE_AUTH_CLIENT_ID,
    redirectUri: window.location.origin + '/callback',
    audience: environment.FAABLE_AUTH_AUDIENCE || undefined,
  });

  /** Current session, reactive. `null` when signed out. */
  readonly session = signal<Session | null>(null);

  /** The signed-in user, or `undefined`. */
  readonly user = computed(() => this.session()?.user);

  /** `false` until the first session lookup finished. */
  readonly ready = signal(false);

  /** Resolves with the current session once the client is initialized. */
  readonly initialized: Promise<Session | null>;

  constructor() {
    // Keep the signal in sync on login, logout, token refresh and cross-tab changes.
    this.auth.onAuthStateChange((_event, session) => this.session.set(session));

    // Seed the initial value (getSession() also refreshes an expired session).
    this.initialized = this.auth.getSession().then(({ data }) => {
      this.session.set(data.session);
      this.ready.set(true);
      return data.session;
    });
  }

  /** Sends the user to the tenant's hosted login. `returnTo` comes back from handleCallback(). */
  signIn(returnTo?: string) {
    return this.auth.signIn(returnTo ? { returnTo } : {});
  }

  signOut() {
    return this.auth.signOut({ scope: 'global', returnTo: window.location.origin });
  }

  /** Finishes the login on the /callback route. */
  handleCallback() {
    return this.auth.handleRedirectCallback();
  }

  /** A fresh access token for API calls (auto-refreshed), or null when signed out. */
  async accessToken(): Promise<string | null> {
    const { data } = await this.auth.getSession();
    return data.session?.access_token ?? null;
  }
}
