import { API_URL } from '$app/env/public';
import { auth } from '#lib/auth.svelte.ts';

/** Calls the API with a fresh access token (getSession() refreshes it when expired). */
export async function apiFetch(path: string): Promise<Response> {
	const { data, error } = await auth.getSession();
	if (error || !data.session) throw new Error('Not signed in');

	return fetch(`${API_URL}${path}`, {
		headers: { authorization: `Bearer ${data.session.access_token}` }
	});
}
