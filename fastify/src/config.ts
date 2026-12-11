// Load .env when there is one (Node 21.7+); real environment variables win.
try {
  process.loadEnvFile()
} catch {}

function required(name: string): string {
  const value = process.env[name]?.trim()
  if (!value) throw new Error(`Missing ${name}. Copy .env.example to .env and fill it in.`)
  return value
}

// The tenant domain, with or without `https://`.
export const DOMAIN = required('FAABLE_AUTH_DOMAIN')
export const AUDIENCE = required('FAABLE_AUTH_AUDIENCE')
export const PORT = Number(process.env.PORT ?? 8000)
