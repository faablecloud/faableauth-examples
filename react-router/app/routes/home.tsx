import { Form, data, useNavigation } from "react-router";
import { API_URL, faableAuth } from "~/auth.server";
import type { Route } from "./+types/home";

export function meta() {
  return [{ title: "Faable Auth + React Router" }];
}

export async function loader({ request }: Route.LoaderArgs) {
  const session = await faableAuth().getSession(request);
  return { user: session?.user ?? null };
}

// "Call API": the browser posts the form, the server calls the API with the
// user's access token. getAccessToken() refreshes it first when it is about to
// expire, and returns the Set-Cookie values that store the refreshed session.
export async function action({ request }: Route.ActionArgs) {
  const token = await faableAuth().getAccessToken(request);
  if (!token) {
    return data({ error: "not signed in" }, { status: 401 });
  }

  const headers = new Headers();
  for (const cookie of token.setCookie) headers.append("set-cookie", cookie);

  const url = `${API_URL}/api/private`;
  try {
    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${token.accessToken}` },
    });
    const text = await res.text();
    let body: unknown = text;
    try {
      body = JSON.parse(text);
    } catch {}
    return data({ url, status: res.status, body }, { headers });
  } catch (e) {
    return data({ url, error: (e as Error).message }, { status: 502, headers });
  }
}

export default function Home({ loaderData, actionData }: Route.ComponentProps) {
  const { user } = loaderData;
  const navigation = useNavigation();

  if (!user) {
    return (
      <>
        <p>You are not signed in.</p>
        {/* A plain <a>: /login is a resource route that redirects to the tenant. */}
        <a className="button" href="/login">
          Sign in
        </a>
      </>
    );
  }

  return (
    <>
      <p>
        Signed in as <strong>{user.name || user.email || user.sub}</strong>
        {user.name && user.email ? ` (${user.email})` : null}
      </p>
      <div className="row">
        <Form method="post">
          <button type="submit" disabled={navigation.state !== "idle"}>
            {navigation.state === "submitting" ? "Calling…" : "Call API"}
          </button>
        </Form>
        <Form method="post" action="/logout" reloadDocument>
          <button type="submit" className="secondary">
            Sign out
          </button>
        </Form>
      </div>
      {actionData ? <pre>{JSON.stringify(actionData, null, 2)}</pre> : null}
    </>
  );
}
