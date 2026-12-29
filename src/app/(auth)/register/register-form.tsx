"use client";

import {
  ArrowRight,
  AtSign,
  Loader2,
  LockKeyhole,
  Mail,
  UserRound,
} from "lucide-react";
import Link from "next/link";
import { useActionState, ViewTransition } from "react";
import { AuthHeading } from "@/components/auth-shell";
import { IconInput } from "@/components/icon-input";
import { LeaveWithKey } from "@/components/leave-with-key";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { createAccount, type RegisterState } from "./actions";

export function RegisterForm({
  authRequestId,
  toPortal,
}: {
  authRequestId?: string;
  toPortal: boolean;
}) {
  const [state, action, pending] = useActionState<RegisterState, FormData>(
    createAccount,
    {},
  );

  const busy = pending || Boolean(state.redirectUrl);

  return (
    <ViewTransition
      enter={{ "nav-forward": "nav-forward", default: "none" }}
      exit={{ "nav-back": "nav-back", default: "none" }}
      default="none"
    >
      <div>
        <AuthHeading title="Create an account">
          It works in every Realm app.
        </AuthHeading>
        <form action={action}>
          <input
            type="hidden"
            name="authRequestId"
            value={authRequestId ?? ""}
          />
          <FieldGroup>
            {state.error ? (
              <Alert variant="destructive">
                <AlertDescription className="first-letter:uppercase">
                  {state.error}
                </AlertDescription>
              </Alert>
            ) : null}
            <Field>
              <FieldLabel htmlFor="name">Name</FieldLabel>
              <IconInput
                icon={UserRound}
                id="name"
                name="name"
                autoComplete="name"
                defaultValue={state.values?.name}
                minLength={2}
                maxLength={100}
                autoFocus
                required
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="username">Username</FieldLabel>
              <IconInput
                icon={AtSign}
                id="username"
                name="username"
                autoComplete="username"
                autoCapitalize="none"
                defaultValue={state.values?.username}
                pattern="[A-Za-z0-9_]{3,30}"
                title="3 to 30 letters, numbers or underscores"
                required
              />
              <FieldDescription>
                3 to 30 letters, numbers or underscores.
              </FieldDescription>
            </Field>
            <Field>
              <FieldLabel htmlFor="email">Email</FieldLabel>
              <IconInput
                icon={Mail}
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                defaultValue={state.values?.email}
                required
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="password">Password</FieldLabel>
              <IconInput
                icon={LockKeyhole}
                id="password"
                name="password"
                type="password"
                autoComplete="new-password"
                minLength={8}
                maxLength={72}
                required
              />
              <FieldDescription>At least 8 characters.</FieldDescription>
            </Field>
            <Button type="submit" size="lg" disabled={busy}>
              Create account
              {busy ? (
                <Loader2 className="animate-spin" aria-hidden />
              ) : (
                <ArrowRight aria-hidden />
              )}
            </Button>
          </FieldGroup>
        </form>
        {state.redirectUrl ? (
          <LeaveWithKey href={state.redirectUrl} toPortal={toPortal} />
        ) : null}
        <p className="mt-8 text-center text-sm text-muted-foreground">
          Already have an account?{" "}
          <Link
            href={
              authRequestId
                ? `/login?authRequestID=${encodeURIComponent(authRequestId)}`
                : "/auth/sign-in"
            }
            prefetch={false}
            transitionTypes={["nav-back"]}
            className="font-medium text-foreground underline-offset-4 hover:underline"
          >
            Sign in
          </Link>
        </p>
      </div>
    </ViewTransition>
  );
}
