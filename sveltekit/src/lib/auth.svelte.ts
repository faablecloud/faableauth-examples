import { createClient, type Session } from '@faable/auth-js';
import {
	FAABLE_AUTH_AUDIENCE,
	FAABLE_AUTH_CLIENT_ID,
	FAABLE_AUTH_DOMAIN
} from '$app/env/public';

// SSR is off (src/routes/+layout.ts), so this module only runs in the browser.
export const auth = createClient({
	domain: FAABLE_AUTH_DOMAIN, // with or without https://
	clientId: FAABLE_AUTH_CLIENT_ID,
	redirectUri: window.location.origin + '/callback',
	audience: FAABLE_AUTH_AUDIENCE
});

// Reactive session state (Svelte 5 runes). Read `authState.session` in any
// component; it updates on login, logout, token refresh and cross-tab changes.
export const authState = $state<{ session: Session | null; ready: boolean }>({
	session: null,
	ready: false
});

auth.onAuthStateChange((_event, session) => {
	authState.session = session;
});

auth.getSession().then(({ data }) => {
	authState.session = data.session;
	authState.ready = true;
});
