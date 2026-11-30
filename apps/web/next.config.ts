import type { NextConfig } from "next";
const config: NextConfig = {
  transpilePackages: ["@practicx/simulation"],
  poweredByHeader: false,
  agentRules: false,
  devIndicators: false,
  experimental: { useTypeScriptCli: false },
  skipTrailingSlashRedirect: !!(
    process.env.DEV_API_ORIGIN || process.env.PRACTICX_API_ORIGIN
  ),
  async rewrites() {
    if (!process.env.DEV_API_ORIGIN) return [];
    return {
      beforeFiles: [
        {
          source: "/api/v1/:path*",
          destination: process.env.DEV_API_ORIGIN + "/api/v1/:path*/",
        },
      ],
      afterFiles: [],
      fallback: [],
    };
  },
};
export default config;
