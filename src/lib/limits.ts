import "server-only";

import { headers } from "next/headers";
import { addressKey, clientAddress } from "@/lib/client-address";
import { createLimiter, type Limiter } from "@/lib/rate-limit";

const MINUTE = 60_000;

/** Per visitor address: each of these makes realm-api check a secret or create an account. */
export const signInLimiter = createLimiter({ max: 20, windowMs: MINUTE });
export const registerLimiter = createLimiter({
  max: 10,
  windowMs: 10 * MINUTE,
});
/** Per visitor address: opening the sign-in or sign-up page looks the request up. */
export const lookupLimiter = createLimiter({ max: 60, windowMs: MINUTE });

/** Per user: actions that ask for the password or a code, so neither can be guessed. */
export const proofLimiter = createLimiter({ max: 10, windowMs: 10 * MINUTE });
/** Per user: everything the portal asks realm-api on their behalf. */
export const userLimiter = createLimiter({ max: 300, windowMs: MINUTE });

/**
 * Counts an attempt by the visitor's address and returns the seconds to wait, or 0. When
 * the address is not known, only realm-api's own limits apply.
 */
export async function hitByAddress(limiter: Limiter): Promise<number> {
  const address = clientAddress(await headers());
  return address ? limiter.hit(addressKey(address)) : 0;
}
