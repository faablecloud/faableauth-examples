import { action, query } from "@solidjs/router";
import { loginRedirect, readSession } from "./faable-auth";

// Server functions: their bodies run only on the server and the browser calls
// them over HTTP. The session cookie is HttpOnly and tokens stay on the server.

// The signed-in user, or null.
export const getUser = query(async () => {
  "use server";
  const session = await readSession();
  return session?.user ?? null;
}, "user");

// The signed-in user; anonymous visitors are sent to the login.
export const requireUser = query(async () => {
  "use server";
  const session = await readSession();
  if (!session) throw loginRedirect("/dashboard");
  return session.user;
}, "requireUser");

// Calls an API on the user's behalf with their access token.
export const callApi = action(async () => {
  "use server";
  const session = await readSession();
  if (!session) throw loginRedirect("/dashboard");

  const url = `${process.env.API_URL || "http://localhost:8000"}/api/private`;
  try {
    const res = await fetch(url, { headers: { Authorization: `Bearer ${session.accessToken}` } });
    const text = await res.text();
    let body: unknown = text;
    try {
      body = JSON.parse(text);
    } catch {}
    return { url, status: res.status, body };
  } catch (e) {
    return { url, status: 0, body: { error: (e as Error).message } };
  }
}, "callApi");
