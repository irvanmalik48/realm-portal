import { type NextRequest, NextResponse } from "next/server";
import { env } from "@/env";
import { contentSecurityPolicy } from "@/lib/csp";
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
  response.cookies.set(SESSION_COOKIE, "", cookieOptions(0));
  return response;
}

const isSignedInPage = (path: string) =>
  /^\/(?:account|admin)(?:\/|$)/.test(path);

/** Renders the page with a policy of its own; Next.js puts the nonce on its scripts. */
function render(request: NextRequest) {
  const policy = contentSecurityPolicy(btoa(crypto.randomUUID()), {
    api: new URL(env.OIDC_ISSUER).origin,
    development: env.NODE_ENV === "development",
  });
  const headers = new Headers(request.headers);
  headers.set("Content-Security-Policy", policy);
  const response = NextResponse.next({ request: { headers } });
  response.headers.set("Content-Security-Policy", policy);
  return response;
}

// Guards signed-in pages and keeps the access token fresh. A refreshed session is written
// both to the response and to the forwarded request, so the page renders with it.
export async function proxy(request: NextRequest) {
  if (!isSignedInPage(request.nextUrl.pathname)) return render(request);

  const session = await unseal<Session>(
    request.cookies.get(SESSION_COOKIE)?.value,
  );
  if (!session) return toSignIn(request);
  if (session.accessTokenExpiresAt - Date.now() > REFRESH_MARGIN_MS)
    return render(request);

  const refreshed = await refreshSession(session);
  if (!refreshed) return toSignIn(request);

  const sealed = await seal(refreshed, SESSION_MAX_AGE);
  request.cookies.set(SESSION_COOKIE, sealed);
  const response = render(request);
  response.cookies.set(SESSION_COOKIE, sealed, cookieOptions(SESSION_MAX_AGE));
  return response;
}

export const config = {
  // Everything but static files, which need neither a session nor a policy
  matcher: [
    "/((?!_next/static|_next/image|favicon|apple-touch-icon\\.png$).*)",
  ],
};
