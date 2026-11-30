"use client";

import { SessionContextProvider } from "@faable/auth-helpers-react";
import { faableauth } from "@/lib/faable";

// The provider needs the browser, so it lives behind a "use client" boundary.
export function ClientSide({ children }: { children: React.ReactNode }) {
  return (
    <SessionContextProvider faableauthClient={faableauth}>
      {children}
    </SessionContextProvider>
  );
}
