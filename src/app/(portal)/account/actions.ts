"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { env } from "@/env";
import { accountApi } from "@/lib/account";
import { requireSession } from "@/lib/current-session";
import { proofLimiter } from "@/lib/limits";
import { providerLabels } from "@/lib/providers";
import { waitMessage } from "@/lib/rate-limit";
import { cookieOptions, SESSION_COOKIE } from "@/lib/session";
import type { AccountSection } from "@/lib/sign-in-again";

export type AccountState = {
  error?: string;
  message?: string;
  /** Set when a new sign-in is needed first: the section to come back to. */
  signInAgain?: AccountSection;
};

const field = (form: FormData, name: string) => {
  const value = form.get(name);
  return typeof value === "string" ? value : "";
};

/** realm-api phrases some errors as fragments. */
const sentence = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/**
 * Says why realm-api refused. Some changes need a recent sign-in; the person then signs in
 * again and repeats the change themselves, so nothing about it is kept.
 */
const refusal = (
  { error, code }: { error: string; code?: string },
  section?: AccountSection,
): AccountState =>
  code === "reauth_required" && section
    ? {
        error:
          "Your last sign-in was a while ago. To confirm it is you, sign in again and then repeat this step.",
        signInAgain: section,
      }
    : { error: sentence(error) };

/** Counts a try at the password or a code. Returns what to say once there were too many. */
async function tooManyProofs(): Promise<string | undefined> {
  const wait = proofLimiter.hit((await requireSession("/account")).sub);
  return wait ? waitMessage(wait) : undefined;
}

async function change(
  path: string,
  init: RequestInit,
  message: string,
  section?: AccountSection,
): Promise<AccountState> {
  const result = await accountApi(path, init);
  if (!result.ok) return refusal(result, section);
  revalidatePath("/account");
  return { message };
}

const patchProfile = (
  values: { full_name?: string; username?: string; avatar_url?: string },
  message: string,
) =>
  change(
    "/profile",
    { method: "PATCH", body: JSON.stringify(values) },
    message,
  );

export async function updateProfile(
  _prev: AccountState,
  form: FormData,
): Promise<AccountState> {
  const full_name = field(form, "name").trim();
  const username = field(form, "username").trim();
  // realm-api ignores empty values, which would look like a successful save
  if (!full_name || !username)
    return { error: "Enter both a name and a username." };
  return patchProfile({ full_name, username }, "Profile saved.");
}

export async function uploadPicture(form: FormData): Promise<AccountState> {
  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0)
    return { error: "Choose a picture first." };
  const body = new FormData();
  body.set("file", file);
  return change("/avatar", { method: "POST", body }, "Picture updated.");
}

/** Uses a picture that is already online; an empty address removes the current one. */
export async function setPictureUrl(url: string): Promise<AccountState> {
  if (url && !(URL.canParse(url) && new URL(url).protocol === "https:"))
    return { error: "Enter an address that starts with https://." };
  return patchProfile(
    { avatar_url: url },
    url ? "Picture updated." : "Picture removed.",
  );
}

export async function changePassword(
  _prev: AccountState,
  form: FormData,
): Promise<AccountState> {
  const password = field(form, "new_password");
  if (password !== field(form, "repeat_password"))
    return { error: "The new passwords do not match." };
  const refused = await tooManyProofs();
  if (refused) return { error: refused };
  return change(
    "/password",
    {
      method: "POST",
      body: JSON.stringify({
        current_password: field(form, "current_password") || undefined,
        new_password: password,
      }),
    },
    "Password saved. Your other devices are signed out.",
    "password",
  );
}

export async function connectProvider(
  _prev: AccountState,
  form: FormData,
): Promise<AccountState> {
  const provider = field(form, "provider");
  if (!Object.hasOwn(providerLabels, provider))
    return { error: "Unknown provider." };
  const result = await accountApi<{ ticket: string }>("/oauth/link-ticket", {
    method: "POST",
  });
  if (!result.ok) return refusal(result, "connections");
  // The ticket is short-lived and only allows linking; the browser never sees the session
  redirect(
    `${env.OIDC_ISSUER}/v1/auth/${provider}?link=${encodeURIComponent(result.data.ticket)}`,
  );
}

export async function disconnectProvider(
  _prev: AccountState,
  form: FormData,
): Promise<AccountState> {
  const provider = field(form, "provider");
  if (!Object.hasOwn(providerLabels, provider))
    return { error: "Unknown provider." };
  return change(
    `/oauth/${provider}`,
    { method: "DELETE" },
    "Disconnected.",
    "connections",
  );
}

export type TwoFactorSetup = { secret: string; qr_code: string };

export async function startTwoFactor(): Promise<
  AccountState & { setup?: TwoFactorSetup }
> {
  const result = await accountApi<TwoFactorSetup>("/2fa/setup", {
    method: "POST",
  });
  if (!result.ok) return refusal(result, "two-factor");
  const { secret, qr_code } = result.data;
  return { setup: { secret, qr_code } };
}

export async function enableTwoFactor(
  code: string,
): Promise<AccountState & { recoveryCodes?: string[] }> {
  const refused = await tooManyProofs();
  if (refused) return { error: refused };
  const result = await accountApi<{ recovery_codes: string[] }>("/2fa/enable", {
    method: "POST",
    body: JSON.stringify({ code }),
  });
  if (!result.ok) return refusal(result, "two-factor");
  revalidatePath("/account");
  return { recoveryCodes: result.data.recovery_codes };
}

export async function disableTwoFactor(
  _prev: AccountState,
  form: FormData,
): Promise<AccountState> {
  const refused = await tooManyProofs();
  if (refused) return { error: refused };
  const proof = field(form, "proof");
  // Passwords have at least 8 characters, so six digits can only be a code
  const isCode = /^\d{6}$/.test(proof.trim());
  return change(
    "/2fa/disable",
    {
      method: "POST",
      body: JSON.stringify(
        isCode ? { code: proof.trim() } : { password: proof },
      ),
    },
    "Two-factor authentication is off.",
  );
}

export async function deleteAccount(
  _prev: AccountState,
  form: FormData,
): Promise<AccountState> {
  const refused = await tooManyProofs();
  if (refused) return { error: refused };
  const result = await accountApi("/delete-account", {
    method: "POST",
    body: JSON.stringify({
      username: field(form, "username"),
      password: field(form, "password") || undefined,
      code: field(form, "code") || undefined,
    }),
  });
  if (!result.ok) return refusal(result, "delete");
  // realm-api has ended every session with the account; this is only the cookie
  (await cookies()).set(SESSION_COOKIE, "", cookieOptions(0));
  redirect("/signed-out?deleted=1");
}
