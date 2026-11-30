import { Title } from "@solidjs/meta";
import { createAsync, useSubmission, type RouteDefinition } from "@solidjs/router";
import { Show } from "solid-js";
import { callApi, requireUser } from "~/lib/session";

// Start loading the user as soon as navigation begins.
export const route = { preload: () => requireUser() } satisfies RouteDefinition;

export default function Dashboard() {
  // `requireUser` redirects anonymous visitors to the login. `deferStream`
  // waits for it before streaming, so that redirect is a real 302.
  const user = createAsync(() => requireUser(), { deferStream: true });
  const call = useSubmission(callApi);

  return (
    <main>
      <Title>Dashboard · Faable Auth + SolidStart</Title>
      <h1>Dashboard</h1>
      <Show when={user()}>
        {(u) => (
          <>
            <p>
              Signed in as <strong>{u().email ?? u().name ?? u().sub}</strong>. These are the claims of
              your verified <code>id_token</code>:
            </p>
            <pre id="user">{JSON.stringify(u(), null, 2)}</pre>
          </>
        )}
      </Show>

      <h2>Call API</h2>
      <p>
        Calls <code>/api/private</code> from the server with your access token.
      </p>
      <form action={callApi} method="post">
        <button type="submit" disabled={call.pending}>
          Call API
        </button>
      </form>
      <Show when={call.result}>
        {(r) => <pre id="api-result">{JSON.stringify(r(), null, 2)}</pre>}
      </Show>

      <p>
        <a rel="external" href="/auth/logout">Sign out</a>
      </p>
    </main>
  );
}
