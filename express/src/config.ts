// Load .env when there is one (Node 21.7+); real environment variables win.
try {
  process.loadEnvFile()
} catch {}

function required(name: string): string {
  const value = process.env[name]?.trim()
  if (!value) throw new Error(`Missing ${name}. Copy .env.example to .env and fill it in.`)
  return value
}

// Accept the tenant domain with or without protocol: `acme.auth.faable.link` becomes
// `https://acme.auth.faable.link`. The issuer never has a trailing slash.
function toIssuer(domain: string): string {
  const url = /^https?:\/\//i.test(domain) ? domain : `https://${domain}`
  return url.replace(/\/+$/, '')
}

export const ISSUER = toIssuer(required('FAABLE_AUTH_DOMAIN'))
export const AUDIENCE = required('FAABLE_AUTH_AUDIENCE')
export const PORT = Number(process.env.PORT ?? 8000)
