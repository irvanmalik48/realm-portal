import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import * as client from "openid-client";
import { env } from "@/env";
import { oidcConfig, signedOutUri } from "@/lib/oidc";
import { SESSION_COOKIE, type Session, unseal } from "@/lib/session";

// POST only, so a cross-site link cannot sign someone out. Ends the SSO session at the
// provider too, which revokes every token issued in it.
export async function POST() {
  const store = await cookies();
  const session = await unseal<Session>(store.get(SESSION_COOKIE)?.value);
  store.delete(SESSION_COOKIE);

  if (!session) {
    return NextResponse.redirect(
      new URL("/signed-out", env.NEXT_PUBLIC_APP_URL),
      303,
    );
  }
  try {
    const endSession = client.buildEndSessionUrl(await oidcConfig(), {
      id_token_hint: session.idToken,
      post_logout_redirect_uri: signedOutUri(),
    });
    return NextResponse.redirect(endSession, 303);
  } catch (error) {
    // This app's own session is gone either way
    console.error("Could not end the Realm session:", error);
    return NextResponse.redirect(
      new URL("/signed-out", env.NEXT_PUBLIC_APP_URL),
      303,
    );
  }
}
