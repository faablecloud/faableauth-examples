import { Title } from "@solidjs/meta";
import { createAsync } from "@solidjs/router";
import { Show } from "solid-js";
import { getUser } from "~/lib/session";

export default function Home() {
  const user = createAsync(() => getUser(), { deferStream: true });

  return (
    <main>
      <Title>Faable Auth + SolidStart</Title>
      <h1>Faable Auth + SolidStart</h1>
      <Show
        when={user()}
        fallback={
          <>
            <p>You are signed out.</p>
            <a class="button" rel="external" href="/auth/login?returnTo=%2Fdashboard">Sign in</a>
          </>
        }
      >
        {(u) => (
          <>
            <p>
              Signed in as <strong>{u().email ?? u().name ?? u().sub}</strong>.
            </p>
            <a class="button" href="/dashboard">Dashboard</a> <a rel="external" href="/auth/logout">Sign out</a>
          </>
        )}
      </Show>
    </main>
  );
}
