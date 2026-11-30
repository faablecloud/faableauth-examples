<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { auth } from '#lib/auth.svelte.ts';

	let message = $state('Signing you in…');

	onMount(async () => {
		// The client already started the code exchange when it was created;
		// this awaits it and returns where to go next.
		const { error, returnTo } = await auth.handleRedirectCallback();
		if (error) message = error.message;
		else goto(returnTo ?? '/', { replaceState: true });
	});
</script>

<p>{message}</p>
