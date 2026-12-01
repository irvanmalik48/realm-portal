import "server-only";

import { env } from "@/env";

// Calls realm-api's login API as the portal's own OIDC client. These endpoints accept
// no other caller, so the browser never talks to them directly.

export type LoginRequestInfo = {
  client_id: string;
  client_name: string;
  login_hint?: string;
  scopes: string[];
  requires_mfa: boolean;
  first_party: boolean;
};

export type LoginResult =
  | { status: "complete"; redirect_url: string }
  | { status: "2fa_required" }
  | { status: "error"; error: string };

const basicAuth = () =>
  `Basic ${Buffer.from(
    `${encodeURIComponent(env.PORTAL_CLIENT_ID)}:${encodeURIComponent(env.PORTAL_CLIENT_SECRET)}`,
  ).toString("base64")}`;

async function call<T>(
  path: string,
  init?: RequestInit,
): Promise<{ status: number; body: T }> {
  const response = await fetch(`${env.OIDC_ISSUER}${path}`, {
    ...init,
    cache: "no-store",
    headers: {
      Authorization: basicAuth(),
      "Content-Type": "application/json",
      ...init?.headers,
    },
  });
  const body = (await response.json().catch(() => ({
    status: "error",
    error: "Sign-in service returned an unexpected response",
  }))) as T;
  return { status: response.status, body };
}

export async function getLoginRequest(
  id: string,
): Promise<LoginRequestInfo | null> {
  const { status, body } = await call<LoginRequestInfo>(
    `/v1/oidc/auth-requests/${encodeURIComponent(id)}`,
  );
  return status === 200 ? body : null;
}

export async function submitPassword(
  authRequestId: string,
  identifier: string,
  password: string,
) {
  const { body } = await call<LoginResult>("/v1/oidc/login/password", {
    method: "POST",
    body: JSON.stringify({
      auth_request_id: authRequestId,
      identifier,
      password,
    }),
  });
  return checkResult(body);
}

export async function submitSecondFactor(authRequestId: string, code: string) {
  const { body } = await call<LoginResult>("/v1/oidc/login/2fa", {
    method: "POST",
    body: JSON.stringify({ auth_request_id: authRequestId, code }),
  });
  return checkResult(body);
}

/** Only follow completion URLs that point back at the provider's completion step. */
function checkResult(result: LoginResult): LoginResult {
  if (
    result.status === "complete" &&
    !result.redirect_url.startsWith(`${env.OIDC_ISSUER}/oidc/login/complete?`)
  ) {
    return {
      status: "error",
      error: "Sign-in service returned an unexpected redirect",
    };
  }
  return result;
}
