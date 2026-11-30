/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_FAABLE_AUTH_DOMAIN: string
  readonly VITE_FAABLE_AUTH_CLIENT_ID: string
  readonly VITE_FAABLE_AUTH_AUDIENCE?: string
  readonly VITE_API_URL?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
