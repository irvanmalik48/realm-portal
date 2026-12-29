"use server";

import { redirect } from "next/navigation";
import { registerAccount, submitPassword } from "@/lib/realm-api";

export type RegisterState = {
  error?: string;
  // Echoed back so a refused attempt keeps what was typed.
  values?: { name: string; username: string; email: string };
  /** Set once signed in: where the browser goes when the key has played out. */
  redirectUrl?: string;
};

const field = (form: FormData, name: string) => {
  const value = form.get(name);
  return typeof value === "string" ? value : "";
};

/** Creates the account and, when an app is waiting for a sign-in, finishes that too. */
export async function createAccount(
  _prev: RegisterState,
  form: FormData,
): Promise<RegisterState> {
  const authRequestId = field(form, "authRequestId");
  const password = field(form, "password");
  const values = {
    name: field(form, "name").trim(),
    username: field(form, "username").trim(),
    email: field(form, "email").trim(),
  };
  const { error } = await registerAccount({
    full_name: values.name,
    username: values.username,
    email: values.email,
    password,
  });
  if (error) return { error, values };

  if (!authRequestId) redirect("/auth/sign-in");
  const signIn = await submitPassword(authRequestId, values.username, password);
  if (signIn.status === "complete")
    return { values, redirectUrl: signIn.redirect_url };
  redirect(`/login?authRequestID=${encodeURIComponent(authRequestId)}`);
}
