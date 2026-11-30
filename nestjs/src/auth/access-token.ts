import type { JWTPayload } from 'jose';

// The claims of a Faable Auth access token that this API reads.
// `scope` and `permissions` are space-separated strings.
export type AccessToken = JWTPayload & {
  scope?: string;
  permissions?: string;
  client_id?: string;
};
