import { faableAuth } from "@/lib/faable-auth";

const API_URL = process.env.API_URL || "http://localhost:8000";

// Calls an API on the user's behalf. The access token never leaves the server;
// getAccessToken() refreshes it first when it is about to expire.
export async function GET() {
  const token = await faableAuth.getAccessToken();
  if (!token) {
    return Response.json({ error: "not signed in" }, { status: 401 });
  }

  try {
    const res = await fetch(`${API_URL}/api/private`, {
      headers: { Authorization: `Bearer ${token.accessToken}` },
    });
    const text = await res.text();
    let body: unknown = text;
    try {
      body = JSON.parse(text);
    } catch {}
    return Response.json({ url: `${API_URL}/api/private`, status: res.status, body });
  } catch (e) {
    return Response.json(
      { url: `${API_URL}/api/private`, error: (e as Error).message },
      { status: 502 },
    );
  }
}
