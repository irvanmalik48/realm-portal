import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    env: {
      OIDC_ISSUER: "https://api.example",
      PORTAL_CLIENT_ID: "portal",
      PORTAL_CLIENT_SECRET: "test-secret",
      SESSION_SECRET: "ab".repeat(32),
      NEXT_PUBLIC_APP_URL: "https://accounts.example",
    },
  },
});
