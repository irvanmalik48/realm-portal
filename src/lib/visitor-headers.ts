import "server-only";

import { headers } from "next/headers";
import { env } from "@/env";
import { clientAddress } from "@/lib/client-address";

/** The credentials of this portal's own OIDC client. */
export const basicAuth = () =>
  `Basic ${Buffer.from(
    `${encodeURIComponent(env.PORTAL_CLIENT_ID)}:${encodeURIComponent(env.PORTAL_CLIENT_SECRET)}`,
  ).toString("base64")}`;

/**
 * Tells realm-api whose request this is, so that its limits count visitors rather than this
 * server. It believes the address only from a caller it knows: the login API is always
 * called with this portal's credentials, and other endpoints get them next to the address.
 * Only for requests to realm-api itself, and never for an answer that visitors share.
 */
export async function visitorHeaders(
  path: string,
): Promise<Record<string, string>> {
  const address = clientAddress(await headers());
  if (!address) return {};
  return path.startsWith("/v1/oidc/")
    ? { "X-Realm-Client-IP": address }
    : { "X-Realm-Client-IP": address, "X-Realm-Client-Auth": basicAuth() };
}
