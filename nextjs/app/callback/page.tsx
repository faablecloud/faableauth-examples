"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { faableauth } from "@/lib/faable";

// Faable Auth redirects here with ?code=… after login. Wait for the code
// exchange to finish, then go back to where the login started.
export default function CallbackPage() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    faableauth.handleRedirectCallback().then(({ error, returnTo }) => {
      if (error) setError(error.message);
      else router.replace(returnTo ?? "/");
    });
  }, [router]);

  return (
    <main>
      {error ? (
        <>
          <p className="error">Sign-in failed: {error}</p>
          <a href="/">Back</a>
        </>
      ) : (
        <p>Signing you in…</p>
      )}
    </main>
  );
}
