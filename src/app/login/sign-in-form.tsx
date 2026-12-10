"use client";

import {
  ArrowRight,
  KeyRound,
  Loader2,
  LockKeyhole,
  LogIn,
  RotateCcw,
  ShieldCheck,
  Smartphone,
  UserRound,
} from "lucide-react";
import { useActionState, useState } from "react";
import { GitHubLogo, GoogleLogo } from "@/components/logos/providers";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from "@/components/ui/input-otp";
import {
  type SignInState,
  signInWithPassword,
  verifySecondFactor,
} from "./actions";

/** An input with an icon inside its leading edge. */
function IconInput({
  icon: Icon,
  ...props
}: React.ComponentProps<typeof Input> & {
  icon: React.ComponentType<{ className?: string }>;
}) {
  return (
    <div className="relative">
      <Icon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
      <Input className="pl-9" {...props} />
    </div>
  );
}

const providerIcons: Record<
  string,
  React.ComponentType<{ className?: string }>
> = {
  google: GoogleLogo,
  github: GitHubLogo,
};

type Props = {
  authRequestId: string;
  clientName: string;
  loginHint?: string;
  requiresMfa: boolean;
  /** Sign-in links for the identity providers realm-api offers. */
  providers: { id: string; label: string; href: string }[];
  /** A provider login already succeeded and the account owes its 2FA code. */
  secondFactorPending: boolean;
  /** Shown above the form, e.g. after a provider login failed. */
  notice?: string;
};

function SecondFactorForm({ authRequestId }: { authRequestId: string }) {
  const [state, action, pending] = useActionState<SignInState, FormData>(
    verifySecondFactor,
    { step: "2fa" },
  );
  const [useRecovery, setUseRecovery] = useState(false);
  const [otp, setOtp] = useState("");

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <ShieldCheck className="size-5" aria-hidden />
          Two-factor check
        </CardTitle>
        <CardDescription>
          {useRecovery
            ? "Enter one of the recovery codes you saved when you turned on 2FA."
            : "Enter the 6-digit code from your authenticator app."}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form action={action}>
          <input type="hidden" name="authRequestId" value={authRequestId} />
          <FieldGroup>
            {state.error ? (
              <Alert variant="destructive">
                <AlertDescription>{state.error}</AlertDescription>
              </Alert>
            ) : null}
            {useRecovery ? (
              <Field>
                <FieldLabel htmlFor="code">Recovery code</FieldLabel>
                <IconInput
                  icon={KeyRound}
                  id="code"
                  name="code"
                  placeholder="XXXX-XXXX"
                  autoComplete="off"
                  autoFocus
                  required
                />
              </Field>
            ) : (
              <Field>
                <FieldLabel htmlFor="code" className="justify-center">
                  Authentication code
                </FieldLabel>
                <InputOTP
                  id="code"
                  name="code"
                  maxLength={6}
                  containerClassName="justify-center"
                  value={otp}
                  onChange={setOtp}
                  autoFocus
                >
                  <InputOTPGroup>
                    <InputOTPSlot index={0} />
                    <InputOTPSlot index={1} />
                    <InputOTPSlot index={2} />
                    <InputOTPSlot index={3} />
                    <InputOTPSlot index={4} />
                    <InputOTPSlot index={5} />
                  </InputOTPGroup>
                </InputOTP>
              </Field>
            )}
            <Button
              type="submit"
              disabled={pending || (!useRecovery && otp.length !== 6)}
            >
              {pending ? (
                <Loader2 className="animate-spin" aria-hidden />
              ) : (
                <ShieldCheck aria-hidden />
              )}
              Verify
            </Button>
            <Button
              type="button"
              variant="link"
              onClick={() => setUseRecovery((v) => !v)}
            >
              {useRecovery ? (
                <Smartphone aria-hidden />
              ) : (
                <RotateCcw aria-hidden />
              )}
              {useRecovery
                ? "Use an authenticator code instead"
                : "Use a recovery code"}
            </Button>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  );
}

export function SignInForm({
  authRequestId,
  clientName,
  loginHint,
  requiresMfa,
  providers,
  secondFactorPending,
  notice,
}: Props) {
  const [state, action, pending] = useActionState<SignInState, FormData>(
    signInWithPassword,
    {
      step: secondFactorPending ? "2fa" : "password",
      error: notice,
    },
  );

  if (state.step === "2fa")
    return <SecondFactorForm authRequestId={authRequestId} />;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <LogIn className="size-5" aria-hidden />
          Sign in
        </CardTitle>
        <CardDescription>
          to continue to{" "}
          <span className="font-medium text-foreground">{clientName}</span>
          {requiresMfa
            ? ". This app requires two-factor authentication."
            : null}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form action={action}>
          <input type="hidden" name="authRequestId" value={authRequestId} />
          <FieldGroup>
            {state.error ? (
              <Alert variant="destructive">
                <AlertDescription>{state.error}</AlertDescription>
              </Alert>
            ) : null}
            <Field>
              <FieldLabel htmlFor="identifier">Username or email</FieldLabel>
              <IconInput
                icon={UserRound}
                id="identifier"
                name="identifier"
                placeholder="Email or username"
                autoComplete="username"
                defaultValue={state.identifier ?? loginHint}
                autoFocus={!loginHint}
                required
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="password">Password</FieldLabel>
              <IconInput
                icon={LockKeyhole}
                id="password"
                name="password"
                placeholder="Enter your password"
                type="password"
                autoComplete="current-password"
                autoFocus={Boolean(loginHint)}
                required
              />
            </Field>
            <Button type="submit" disabled={pending}>
              Continue
              {pending ? (
                <Loader2 className="animate-spin" aria-hidden />
              ) : (
                <ArrowRight aria-hidden />
              )}
            </Button>
          </FieldGroup>
        </form>
        {providers.length > 0 ? (
          <div className="mt-6 flex flex-col gap-3">
            <div className="flex items-center gap-3 text-xs text-muted-foreground">
              <span className="h-px flex-1 bg-border" />
              or continue with
              <span className="h-px flex-1 bg-border" />
            </div>
            {providers.map((p) => {
              const Icon = providerIcons[p.id];
              return (
                <a
                  key={p.id}
                  href={p.href}
                  className={buttonVariants({
                    variant: "outline",
                    className: "w-full",
                  })}
                >
                  {Icon ? <Icon className="size-4" /> : null}
                  {p.label}
                </a>
              );
            })}
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
