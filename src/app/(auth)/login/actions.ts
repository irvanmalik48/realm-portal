"use server";

import { submitPassword, submitSecondFactor } from "@/lib/realm-api";

export type SignInState = {
  step: "password" | "2fa";
  error?: string;
  // Echoed back so a failed attempt keeps what was typed.
  identifier?: string;
  /** Set once signed in: where the browser goes when the key has played out. */
  redirectUrl?: string;
};

const field = (form: FormData, name: string) => {
  const value = form.get(name);
  return typeof value === "string" ? value : "";
};

// Both steps end by handing the browser realm-api's completion URL, which only works in
// the browser that started the sign-in.

export async function signInWithPassword(
  _prev: SignInState,
  form: FormData,
): Promise<SignInState> {
  const authRequestId = field(form, "authRequestId");
  const identifier = field(form, "identifier").trim();
  const password = field(form, "password");
  if (!identifier || !password) {
    return {
      step: "password",
      error: "Enter your username or email and your password.",
    };
  }
  const result = await submitPassword(authRequestId, identifier, password);
  if (result.status === "2fa_required") return { step: "2fa" };
  if (result.status === "error")
    return { step: "password", error: result.error, identifier };
  return {
    step: "password",
    identifier,
    redirectUrl: result.redirect_url,
  };
}

export async function verifySecondFactor(
  _prev: SignInState,
  form: FormData,
): Promise<SignInState> {
  const authRequestId = field(form, "authRequestId");
  const code = field(form, "code").trim();
  if (!code)
    return {
      step: "2fa",
      error: "Enter the code from your authenticator app or a recovery code.",
    };
  const result = await submitSecondFactor(authRequestId, code);
  if (result.status === "error") return { step: "2fa", error: result.error };
  if (result.status !== "complete")
    return {
      step: "2fa",
      error: "Unexpected response; start again from the app.",
    };
  return { step: "2fa", redirectUrl: result.redirect_url };
}
