import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=()",
  },
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  },
];

// Keeps other sites' windows apart from this one, while the sign-in page can still open a
// provider's popup. The page the popup ends on is left out, so that it can close itself.
const openerPolicy = [
  { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
];

const nextConfig: NextConfig = {
  reactCompiler: true,
  productionBrowserSourceMaps: false,
  poweredByHeader: false,
  async headers() {
    // The Content-Security-Policy differs per request, so src/proxy.ts sets it
    return [
      { source: "/:path*", headers: securityHeaders },
      { source: "/((?!login/popup).*)", headers: openerPolicy },
      // These answers carry sign-in cookies and codes
      {
        source: "/auth/:path*",
        headers: [{ key: "Cache-Control", value: "no-store" }],
      },
    ];
  },
};

export default nextConfig;
