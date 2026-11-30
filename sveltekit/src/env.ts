import { defineEnvVars } from '@sveltejs/kit/env';

// SvelteKit 3 reads these from the environment / `.env` and exposes them
// through `$app/env/public`. `static: true` inlines them at build time, which
// is what a static SPA needs.
const required = (name: string) => (value: string | undefined) => {
	if (!value) throw new Error(`${name} is not set. Copy .env.example to .env and fill it in.`);
	return value;
};

export const variables = defineEnvVars({
	FAABLE_AUTH_DOMAIN: {
		public: true,
		static: true,
		description: 'Faable Auth tenant domain, e.g. acme.auth.faable.link',
		schema: required('FAABLE_AUTH_DOMAIN')
	},
	FAABLE_AUTH_CLIENT_ID: {
		public: true,
		static: true,
		description: 'Client id of the SPA client',
		schema: required('FAABLE_AUTH_CLIENT_ID')
	},
	FAABLE_AUTH_AUDIENCE: {
		public: true,
		static: true,
		description: 'Optional API identifier the access token is issued for',
		schema: (value) => value || undefined
	},
	API_URL: {
		public: true,
		static: true,
		description: 'Base URL of the API to call',
		schema: (value) => (value || 'http://localhost:8000').replace(/\/+$/, '')
	}
});
