declare namespace App {
  interface Locals {
    /** The decrypted session (user + tokens), or null when signed out. Server-only. */
    session: import("@faable/auth-js/nextjs").ServerSession | null;
  }
}
