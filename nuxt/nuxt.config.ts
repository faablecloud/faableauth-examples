// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  css: ['~/assets/main.css'],
  app: {
    head: { title: 'Faable Auth + Nuxt' }
  },
  // Public runtime config: set at runtime with NUXT_PUBLIC_* env vars (see .env.example).
  runtimeConfig: {
    public: {
      faableAuthDomain: '', // NUXT_PUBLIC_FAABLE_AUTH_DOMAIN
      faableAuthClientId: '', // NUXT_PUBLIC_FAABLE_AUTH_CLIENT_ID
      faableAuthAudience: '', // NUXT_PUBLIC_FAABLE_AUTH_AUDIENCE (optional)
      apiUrl: 'http://localhost:8000' // NUXT_PUBLIC_API_URL (optional)
    }
  }
})
