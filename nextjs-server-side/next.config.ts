import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // Don't let `next dev` write an AGENTS.md into the example.
  agentRules: false,
};

export default nextConfig;
