import type { Metadata } from "next";
import Link from "next/link";
import { AuthHeading } from "@/components/auth-shell";
import { buttonVariants } from "@/components/ui/button";

export const metadata: Metadata = { title: "Signed out" };

export default async function SignedOutPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; deleted?: string }>;
}) {
  const { error, deleted } = await searchParams;
  if (deleted)
    return (
      <AuthHeading title="Your account is deleted">
        You are signed out of every Realm app.
      </AuthHeading>
    );
  const failed = error === "sign-in-failed";
  const unavailable = error === "unavailable";
  return (
    <>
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
    </>
  );
}
