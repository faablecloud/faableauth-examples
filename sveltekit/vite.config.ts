import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

export default defineConfig({
	plugins: [
		sveltekit({
			compilerOptions: {
				// Runes mode for the whole project (the default in Svelte 6).
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true
			},
			// A client-side SPA: every route falls back to index.html, so /callback
			// works on any static host.
			adapter: adapter({ fallback: 'index.html' })
		})
	]
});
