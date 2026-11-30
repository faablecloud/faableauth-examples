import { registerAs } from '@nestjs/config';

// Accept the tenant domain with or without protocol: `acme.auth.faable.link` becomes
// `https://acme.auth.faable.link`. The issuer never has a trailing slash.
export function toIssuer(domain: string): string {
  const url = /^https?:\/\//i.test(domain) ? domain : `https://${domain}`;
  return url.replace(/\/+$/, '');
}

function required(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(
      `Missing ${name}. Copy .env.example to .env and fill it in.`,
    );
  }
  return value;
}

// Read with `configService.getOrThrow<AuthConfig>('auth')` or by injecting `authConfig.KEY`.
export const authConfig = registerAs('auth', () => ({
  issuer: toIssuer(required('FAABLE_AUTH_DOMAIN')),
  audience: required('FAABLE_AUTH_AUDIENCE'),
}));

export type AuthConfig = ReturnType<typeof authConfig>;
