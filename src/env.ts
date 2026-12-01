import { createEnv } from "@t3-oss/env-nextjs";
import { z } from "zod";

export const env = createEnv({
  server: {
    // realm-api base URL; it is also the OIDC issuer.
    OIDC_ISSUER: z.url().default("http://localhost:8080"),
    PORTAL_CLIENT_ID: z.string().min(1).default("realm-portal"),
    PORTAL_CLIENT_SECRET: z.string().min(1),
    // 64 hex characters; encrypts the portal's session cookie.
    SESSION_SECRET: z
      .string()
      .regex(/^[0-9a-f]{64}$/i, "must be 64 hex characters"),
    NODE_ENV: z
      .enum(["development", "test", "production"])
      .default("development"),
  },
  client: {
    NEXT_PUBLIC_APP_URL: z.url().default("http://localhost:3002"),
  },
  experimental__runtimeEnv: {
    NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
  },
});
