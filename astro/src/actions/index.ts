import { ActionError, defineAction } from "astro:actions";
import { API_URL } from "astro:env/server";

export const server = {
  // Calls an API on the user's behalf. Runs on the server: the access token
  // never reaches the browser.
  callApi: defineAction({
    accept: "form",
    handler: async (_input, context) => {
      const session = context.locals.session;
      if (!session) throw new ActionError({ code: "UNAUTHORIZED", message: "not signed in" });

      const url = `${API_URL}/api/private`;
      try {
        const res = await fetch(url, {
          headers: { Authorization: `Bearer ${session.accessToken}` },
        });
        const text = await res.text();
        let body: unknown = text;
        try {
          body = JSON.parse(text);
        } catch {}
        return { url, status: res.status, body };
      } catch (e) {
        return { url, status: 0, body: { error: (e as Error).message } };
      }
    },
  }),
};
