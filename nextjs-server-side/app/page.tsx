import { Suspense } from "react";
import { faableAuth } from "@/lib/faable-auth";
import { CallApiButton } from "./CallApiButton";

export default function Home() {
  return (
    <Suspense fallback={<p>Loading…</p>}>
      <Session />
    </Suspense>
  );
}

// A Server Component: the session is read from the HttpOnly cookie on the
// server, so the page is rendered for the right user before it is sent.
async function Session() {
  const session = await faableAuth.getSession();

  if (!session) {
    return (
      <>
        <p>You are not signed in.</p>
        {/* A plain <a>: /auth/login is a Route Handler, not a page. */}
        <a className="button" href="/auth/login">
          Sign in
        </a>
      </>
    );
  }

  const { name, email } = session.user;
  return (
    <>
      <p>
        Signed in as <strong>{name || email}</strong>
        {name && email ? ` (${email})` : null}
      </p>
      <div className="row">
        <CallApiButton />
        <a className="button secondary" href="/auth/logout">
          Sign out
        </a>
      </div>
    </>
  );
}
