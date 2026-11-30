import { redirect } from "react-router";
import { faableAuth } from "~/auth.server";
import type { Route } from "./+types/dashboard";

export function meta() {
  return [{ title: "Dashboard · Faable Auth + React Router" }];
}

// A protected route: the loader runs on the server before anything renders,
// so a signed-out visitor never gets the page, only a redirect to sign in.
export async function loader({ request }: Route.LoaderArgs) {
  const session = await faableAuth().getSession(request);
  if (!session) {
    const { pathname, search } = new URL(request.url);
    const returnTo = encodeURIComponent(pathname + search);
    throw redirect(`/login?returnTo=${returnTo}`);
  }
  // Send the browser what it needs to render, never the tokens.
  return { user: session.user };
}

export default function Dashboard({ loaderData }: Route.ComponentProps) {
  return (
    <>
      <h2>Dashboard</h2>
      <p>Only signed-in users get this page. Claims of your verified id_token:</p>
      <pre>{JSON.stringify(loaderData.user, null, 2)}</pre>
    </>
  );
}
