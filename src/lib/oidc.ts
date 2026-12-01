import "server-only";

import * as client from "openid-client";
import { env } from "@/env";
import type { Session } from "@/lib/session";

let configPromise: Promise<client.Configuration> | null = null;

/** The portal's own OIDC client configuration, discovered once per server instance. */
export function oidcConfig(): Promise<client.Configuration> {
  if (!configPromise) {
    const issuer = new URL(env.OIDC_ISSUER);
    configPromise = client
      .discovery(
        issuer,
        env.PORTAL_CLIENT_ID,
        { id_token_signed_response_alg: "EdDSA" },
        client.ClientSecretBasic(env.PORTAL_CLIENT_SECRET),
        issuer.protocol === "http:"
          ? { execute: [client.allowInsecureRequests] }
          : undefined,
      )
      .catch((error: unknown) => {
        configPromise = null;
        throw error;
      });
  }
  return configPromise;
}

export const redirectUri = () => `${env.NEXT_PUBLIC_APP_URL}/auth/callback`;
export const signedOutUri = () => `${env.NEXT_PUBLIC_APP_URL}/signed-out`;

type TokenSet = client.TokenEndpointResponse &
  client.TokenEndpointResponseHelpers;

/** Builds the session from a token response, keeping the previous refresh token if none was issued. */
export async function sessionFromTokens(
  tokens: TokenSet,
  previous?: Session,
): Promise<Session> {
  const config = await oidcConfig();
  const claims = tokens.claims();
  const sub = claims?.sub ?? previous?.sub;
  if (!sub) throw new Error("token response carried no subject");
  const userinfo = await client.fetchUserInfo(config, tokens.access_token, sub);
  return {
    sub,
    name: userinfo.name,
    email: userinfo.email,
    username: userinfo.preferred_username,
    accessToken: tokens.access_token,
    accessTokenExpiresAt: Date.now() + (tokens.expiresIn() ?? 300) * 1000,
    refreshToken: tokens.refresh_token ?? previous?.refreshToken,
    idToken: tokens.id_token ?? previous?.idToken ?? "",
  };
}

/** Exchanges the refresh token; returns null when the grant is no longer valid. */
export async function refreshSession(
  session: Session,
): Promise<Session | null> {
  if (!session.refreshToken) return null;
  try {
    const tokens = await client.refreshTokenGrant(
      await oidcConfig(),
      session.refreshToken,
    );
    return await sessionFromTokens(tokens, session);
  } catch {
    return null;
  }
}
