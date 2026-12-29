import "server-only";

import { requireSession, toSignIn } from "@/lib/current-session";
import { fetchApi } from "@/lib/fetch-api";
import { userLimiter } from "@/lib/limits";
import { waitMessage } from "@/lib/rate-limit";
import { visitorHeaders } from "@/lib/visitor-headers";

export type ApiResult<T> =
  | { ok: true; data: T }
  | {
      ok: false;
      status: number;
      error: string;
      /** Names the reason, for the few errors that need more than showing a message. */
      code?: string;
    };

/** Calls realm-api as the signed-in user. `returnTo` is used when they have to sign in again. */
export async function userApi<T>(
  path: string,
  returnTo: string,
  init?: RequestInit,
): Promise<ApiResult<T>> {
  const session = await requireSession(returnTo);
  const wait = userLimiter.hit(session.sub);
  if (wait) return { ok: false, status: 429, error: waitMessage(wait) };
  const headers = new Headers(init?.headers);
  headers.set("Authorization", `Bearer ${session.accessToken}`);
  for (const [name, value] of Object.entries(await visitorHeaders(path)))
    headers.set(name, value);
  // A form sets its own content type, which carries the boundary
  if (!(init?.body instanceof FormData))
    headers.set("Content-Type", "application/json");
  let response: Response;
  try {
    // The status is checked right after the error message is read
    // react-doctor-disable-next-line react-doctor/no-fetch-response-used-without-status-check
    response = await fetchApi(path, { ...init, headers });
  } catch {
    return { ok: false, status: 503, error: "realm-api is unreachable" };
  }
  // The session was ended elsewhere, such as by a password change on another device
  if (response.status === 401) toSignIn(returnTo);
  const body = (await response.json().catch(() => ({}))) as T & {
    error?: string;
    code?: string;
  };
  if (response.status === 429)
    return {
      ok: false,
      status: 429,
      error: waitMessage(
        Number(response.headers.get("retry-after")),
        body.error,
      ),
    };
  if (!response.ok) {
    return {
      ok: false,
      status: response.status,
      error: body.error ?? `Request failed (${response.status})`,
      code: body.code,
    };
  }
  return { ok: true, data: body };
}
