import type { Config } from "@react-router/dev/config";

export default {
  // Server-side rendering: loaders and actions run on the server, which is
  // where the session cookie is read and the tokens are kept.
  ssr: true,
} satisfies Config;
