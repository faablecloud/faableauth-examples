<script lang="ts">
	import favicon from '#lib/assets/favicon.svg';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
	<title>Faable Auth + SvelteKit</title>
</svelte:head>

<main>
	<h1>Faable Auth + SvelteKit</h1>
	{@render children()}
</main>

<style>
	:global(body) {
		margin: 0;
		font-family: system-ui, sans-serif;
		color: #1f2430;
		background: #f6f7f9;
	}
	main {
		max-width: 40rem;
		margin: 3rem auto;
		padding: 0 1rem;
	}
	h1 {
		font-size: 1.5rem;
	}
	:global(button) {
		font: inherit;
		padding: 0.5rem 1rem;
		margin-right: 0.5rem;
		border: 1px solid #c7ccd6;
		border-radius: 6px;
		background: #fff;
		cursor: pointer;
	}
	:global(button.primary) {
		background: #5b5bd6;
		border-color: #5b5bd6;
		color: #fff;
	}
	:global(pre) {
		padding: 1rem;
		background: #fff;
		border: 1px solid #e2e5ea;
		border-radius: 6px;
		overflow-x: auto;
	}
</style>
