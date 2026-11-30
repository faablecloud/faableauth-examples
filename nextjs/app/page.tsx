"use client";

import { useState } from "react";
import { useSessionContext, useUser } from "@faable/auth-helpers-react";
import { API_URL, faableauth } from "@/lib/faable";

export default function Home() {
  const { session, isLoading } = useSessionContext();
  const user = useUser();
  const [result, setResult] = useState<string | null>(null);

  // Opens the tenant's hosted login (Authorization Code + PKCE).
  const signIn = () =>
    faableauth.signIn({ redirectTo: `${window.location.origin}/callback` });

  const signOut = async () => {
    await faableauth.signOut();
    setResult(null);
  };

  // Send the access token to one of the API examples.
  const callApi = async () => {
    if (!session) return;
    try {
      const res = await fetch(`${API_URL}/api/private`, {
        headers: { Authorization: `Bearer ${session.access_token}` },
      });
      const body = await res.text();
      setResult(`${res.status} ${res.statusText}\n${pretty(body)}`);
    } catch (e) {
      setResult(`Request failed: ${(e as Error).message}`);
    }
  };

  return (
    <main>
      <h1>Faable Auth + Next.js</h1>
      {isLoading ? (
        <p>Loading…</p>
      ) : !session ? (
        <>
          <p>You are not signed in.</p>
          <button onClick={signIn}>Sign in</button>
        </>
      ) : (
        <>
          <p>
            Signed in as <strong>{user?.name || user?.email}</strong>
            {user?.name && user.email ? ` (${user.email})` : null}
          </p>
          <div className="row">
            <button onClick={callApi}>Call API</button>
            <button className="secondary" onClick={signOut}>
              Sign out
            </button>
          </div>
          <p className="hint">
            Calls <code>{API_URL}/api/private</code> with the access token.
          </p>
          {result && <pre>{result}</pre>}
        </>
      )}
    </main>
  );
}

function pretty(body: string) {
  try {
    return JSON.stringify(JSON.parse(body), null, 2);
  } catch {
    return body;
  }
}
