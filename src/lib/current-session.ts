import "server-only";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE, type Session, unseal } from "@/lib/session";

/** The signed-in user's session; the proxy has already refreshed or rejected it. */
export async function requireSession(returnTo: string): Promise<Session> {
  const session = await unseal<Session>(
    (await cookies()).get(SESSION_COOKIE)?.value,
  );
  if (!session) toSignIn(returnTo);
  return session;
}

export function toSignIn(returnTo: string): never {
  redirect(`/auth/sign-in?returnTo=${encodeURIComponent(returnTo)}`);
}
