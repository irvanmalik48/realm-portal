import "server-only";

import { headers } from "next/headers";
import { env } from "@/env";
import { clientAddress } from "@/lib/client-address";
import { fetchApi } from "@/lib/fetch-api";
import {
  hitByAddress,
  lookupLimiter,
  registerLimiter,
  signInLimiter,
} from "@/lib/limits";
import { providerLabels } from "@/lib/providers";
import { waitMessage } from "@/lib/rate-limit";

// Calls realm-api's login API as the portal's own OIDC client. These endpoints accept
// no other caller, so the browser never talks to them directly.

export type LoginRequestInfo = {
  client_id: string;
  client_name: string;
  login_hint?: string;
  scopes: string[];
  requires_mfa: boolean;
  first_party: boolean;
  providers?: string[];
  second_factor_pending?: boolean;
};

/**
 * Links that start a Google or GitHub login at realm-api for this sign-in request. The
 * browser goes there directly, so the provider's callback lands back on realm-api, which
 * finishes the same request (and still asks for a 2FA code when the account has one).
 */
export function providerLinks(authRequestId: string, providers: string[] = []) {
  return providers
    .filter((id) => id in providerLabels)
    .map((id) => ({
      id,
      label: providerLabels[id],
      href: `${env.OIDC_ISSUER}/v1/auth/${id}?oidc=${encodeURIComponent(authRequestId)}`,
    }));
}

const loginErrors: Record<string, string> = {
  oauth_state:
    "That sign-in took too long or was opened in another tab. Try again.",
  oauth_failed: "The provider did not complete the sign-in. Try again.",
  email_conflict:
    "An account with this email already exists. Sign in with your password, then link the provider from your account.",
  email_unverified: "The provider has not verified your email address.",
  account_deactivated: "This account has been deactivated.",
  mfa_required:
    "This app requires two-factor authentication. Sign in to Realm Accounts and turn it on there first.",
  request_expired: "This sign-in expired. Go back to the app and try again.",
};

export const loginErrorMessage = (code?: string) =>
  code
    ? Object.hasOwn(loginErrors, code)
      ? loginErrors[code]
      : "Sign-in failed. Try again."
    : undefined;

export type LoginResult =
  | { status: "complete"; redirect_url: string }
  | { status: "2fa_required" }
  | { status: "error"; error: string };

const basicAuth = () =>
  `Basic ${Buffer.from(
    `${encodeURIComponent(env.PORTAL_CLIENT_ID)}:${encodeURIComponent(env.PORTAL_CLIENT_SECRET)}`,
  ).toString("base64")}`;

/**
 * Tells realm-api whose request this is, so that its limits count visitors rather than this
 * server. It believes the address only from a caller it knows: the login API is always
 * called with this portal's credentials, and other endpoints get them next to the address.
 */
async function visitorHeaders(path: string): Promise<Record<string, string>> {
  const address = clientAddress(await headers());
  if (!address) return {};
  return path.startsWith("/v1/oidc/")
    ? { "X-Realm-Client-IP": address }
    : { "X-Realm-Client-IP": address, "X-Realm-Client-Auth": basicAuth() };
}

async function call<T>(
  path: string,
  init?: RequestInit,
): Promise<{ status: number; body: T }> {
  const visitor = await visitorHeaders(path);
  let response: Response;
  try {
    // Callers decide by the returned status
    // react-doctor-disable-next-line react-doctor/no-fetch-response-used-without-status-check
    response = await fetchApi(path, {
      ...init,
      headers: {
        Authorization: basicAuth(),
        "Content-Type": "application/json",
        ...visitor,
        ...init?.headers,
      },
    });
  } catch {
    return {
      status: 503,
      body: {
        status: "error",
        error: "Sign-in is unavailable right now. Try again in a moment.",
      } as T,
    };
  }
  if (response.status === 429) {
    const refusal = await response.json().catch(() => null);
    return {
      status: 429,
      body: {
        status: "error",
        error: waitMessage(
          Number(response.headers.get("retry-after")),
          refusal?.error,
        ),
      } as T,
    };
  }
  const body = (await response.json().catch(() => ({
    status: "error",
    error: "Sign-in service returned an unexpected response",
  }))) as T;
  return { status: response.status, body };
}

/** Looks up a sign-in request; null means it expired, "unavailable" to try again later. */
export async function getLoginRequest(
  id: string,
): Promise<LoginRequestInfo | "unavailable" | null> {
  if (await hitByAddress(lookupLimiter)) return "unavailable";
  const { status, body } = await call<LoginRequestInfo>(
    `/v1/oidc/auth-requests/${encodeURIComponent(id)}`,
  );
  if (status >= 500 || status === 429) return "unavailable";
  return status === 200 ? body : null;
}

export async function submitPassword(
  authRequestId: string,
  identifier: string,
  password: string,
): Promise<LoginResult> {
  const wait = await hitByAddress(signInLimiter);
  if (wait) return { status: "error", error: waitMessage(wait) };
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

/** Creates an account. Returns the reason when realm-api refuses it. */
export async function registerAccount(input: {
  full_name: string;
  username: string;
  email: string;
  password: string;
}): Promise<{ error?: string }> {
  const wait = await hitByAddress(registerLimiter);
  if (wait) return { error: waitMessage(wait) };
  const { status, body } = await call<{ error?: string }>("/v1/auth/register", {
    method: "POST",
    body: JSON.stringify(input),
  });
  if (status === 201) return {};
  return {
    error: body.error ?? "The account could not be created. Try again.",
  };
}

export async function submitSecondFactor(
  authRequestId: string,
  code: string,
): Promise<LoginResult> {
  const wait = await hitByAddress(signInLimiter);
  if (wait) return { status: "error", error: waitMessage(wait) };
  const { body } = await call<LoginResult>("/v1/oidc/login/2fa", {
    method: "POST",
    body: JSON.stringify({ auth_request_id: authRequestId, code }),
  });
  return checkResult(body);
}

/**
 * Only follow completion URLs that point back at the provider's completion step. Errors
 * from outside the login API carry no status of their own.
 */
function checkResult(
  result: LoginResult | { status?: undefined; error?: string },
): LoginResult {
  if (result.status === "2fa_required") return result;
  if (result.status !== "complete")
    return {
      status: "error",
      error: result.error ?? "Sign-in failed. Try again.",
    };
  if (
    !result.redirect_url?.startsWith(`${env.OIDC_ISSUER}/oidc/login/complete?`)
  )
    return {
      status: "error",
      error: "Sign-in service returned an unexpected redirect",
    };
  return result;
}
