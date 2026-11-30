<script lang="ts">
	import { auth, authState } from '#lib/auth.svelte.ts';
	import { apiFetch } from '#lib/api.ts';
	import { API_URL } from '$app/env/public';

	let result = $state('');
	const user = $derived(authState.session?.user);

	async function callApi() {
		result = 'Loading…';
		try {
			const res = await apiFetch('/api/private');
			const body = await res.text();
			result = `${res.status} ${res.statusText}\n${body}`;
		} catch (error) {
			result = `Error: ${error instanceof Error ? error.message : String(error)}`;
		}
	}
</script>

{#if !authState.ready}
	<p>Loading…</p>
{:else if !user}
	<p>You are signed out.</p>
	<button class="primary" onclick={() => auth.signIn()}>Sign in</button>
{:else}
	<p>Signed in as <strong>{user.name ?? user.email}</strong> ({user.email})</p>
	<button class="primary" onclick={callApi}>Call API</button>
	<button onclick={() => auth.signOut({ scope: 'global', returnTo: window.location.origin })}>
		Sign out
	</button>
	{#if result}
		<p>GET {API_URL}/api/private</p>
		<pre>{result}</pre>
	{/if}
{/if}
