import { Suspense } from "react";
import { redirect } from "next/navigation";
import { faableAuth } from "@/lib/faable-auth";

export default function DashboardPage() {
  return (
    <Suspense fallback={<p>Loading…</p>}>
      <Dashboard />
    </Suspense>
  );
}

async function Dashboard() {
  // proxy.ts already sends anonymous visitors to the login; checking here too
  // keeps the page safe if the proxy matcher ever changes.
  const session = await faableAuth.getSession();
  if (!session) redirect("/auth/login?returnTo=/dashboard");

  return (
    <>
      <p>
        A protected page. These are the claims of your verified <code>id_token</code>:
      </p>
      <pre>{JSON.stringify(session.user, null, 2)}</pre>
    </>
  );
}
