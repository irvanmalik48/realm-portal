import { type NextRequest, NextResponse } from "next/server";
import { refreshSession } from "@/lib/oidc";
import {
  cookieOptions,
  SESSION_COOKIE,
  SESSION_MAX_AGE,
  type Session,
  seal,
  unseal,
} from "@/lib/session";

const REFRESH_MARGIN_MS = 60_000;

function toSignIn(request: NextRequest) {
  const url = new URL("/auth/sign-in", request.url);
  url.searchParams.set(
    "returnTo",
    request.nextUrl.pathname + request.nextUrl.search,
  );
  const response = NextResponse.redirect(url);
  response.cookies.delete(SESSION_COOKIE);
  return response;
}

// Guards signed-in pages and keeps the access token fresh. A refreshed session is written
// both to the response and to the forwarded request, so the page renders with it.
export async function proxy(request: NextRequest) {
  const session = await unseal<Session>(
    request.cookies.get(SESSION_COOKIE)?.value,
  );
  if (!session) return toSignIn(request);
  if (session.accessTokenExpiresAt - Date.now() > REFRESH_MARGIN_MS)
    return NextResponse.next();

  const refreshed = await refreshSession(session);
  if (!refreshed) return toSignIn(request);

  const sealed = await seal(refreshed, SESSION_MAX_AGE);
  request.cookies.set(SESSION_COOKIE, sealed);
  const response = NextResponse.next({ request: { headers: request.headers } });
  response.cookies.set(SESSION_COOKIE, sealed, cookieOptions(SESSION_MAX_AGE));
  return response;
}

export const config = {
  matcher: ["/account/:path*", "/admin/:path*"],
};
