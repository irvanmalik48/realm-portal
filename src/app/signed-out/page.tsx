import type { Metadata } from "next";
import Link from "next/link";
import { AuthHeading, AuthShell } from "@/components/auth-shell";
import { buttonVariants } from "@/components/ui/button";

export const metadata: Metadata = { title: "Signed out" };

export default async function SignedOutPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  const failed = error === "sign-in-failed";
  const unavailable = error === "unavailable";
  return (
    <AuthShell>
      <AuthHeading
        title={
          failed || unavailable ? "Sign-in did not finish" : "You're signed out"
        }
      >
        {unavailable
          ? "Realm sign-in cannot be reached right now. Try again in a moment."
          : failed
            ? "The sign-in expired or was started in another tab. Try again."
            : "Your session has ended in every Realm app that used it."}
      </AuthHeading>
      <Link
        href="/auth/sign-in"
        prefetch={false}
        className={buttonVariants({ size: "lg", className: "w-full" })}
      >
        Sign in again
      </Link>
    </AuthShell>
  );
}
