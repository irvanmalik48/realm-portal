import "server-only";

import { env } from "@/env";
import { requireSession, toSignIn } from "@/lib/current-session";

export type ApiResult<T> =
  { ok: true; data: T } | { ok: false; status: number; error: string };

/** Calls realm-api as the signed-in user. `returnTo` is used when they have to sign in again. */
export async function userApi<T>(
  path: string,
  returnTo: string,
  init?: RequestInit,
): Promise<ApiResult<T>> {
  const session = await requireSession(returnTo);
  const headers = new Headers(init?.headers);
  headers.set("Authorization", `Bearer ${session.accessToken}`);
  // A form sets its own content type, which carries the boundary
  if (!(init?.body instanceof FormData))
    headers.set("Content-Type", "application/json");
  let response: Response;
  try {
    // The status is checked right after the error message is read
    // react-doctor-disable-next-line react-doctor/no-fetch-response-used-without-status-check
    response = await fetch(`${env.OIDC_ISSUER}${path}`, {
      ...init,
      cache: "no-store",
      headers,
    });
  } catch {
    return { ok: false, status: 503, error: "realm-api is unreachable" };
  }
  // The session was ended elsewhere, such as by a password change on another device
  if (response.status === 401) toSignIn(returnTo);
  const body = (await response.json().catch(() => ({}))) as T & {
    error?: string;
  };
  if (!response.ok) {
    return {
      ok: false,
      status: response.status,
      error: body.error ?? `Request failed (${response.status})`,
    };
  }
  return { ok: true, data: body };
}
