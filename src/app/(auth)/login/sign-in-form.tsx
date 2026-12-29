"use client";

import {
  ArrowRight,
  KeyRound,
  Loader2,
  LockKeyhole,
  RotateCcw,
  ShieldCheck,
  Smartphone,
  UserRound,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  startTransition,
  useActionState,
  useEffect,
  useState,
  ViewTransition,
} from "react";
import { AuthHeading } from "@/components/auth-shell";
import { IconInput } from "@/components/icon-input";
import { LeaveWithKey } from "@/components/leave-with-key";
import { GitHubLogo, GoogleLogo } from "@/components/logos/providers";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from "@/components/ui/input-otp";
import {
  nextStepUrl,
  openPopup,
  POPUP_CHANNEL,
  type PopupMessage,
} from "@/lib/popup-sign-in";
import {
  type SignInState,
  signInWithPassword,
  verifySecondFactor,
} from "./actions";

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
  /** The sign-in is for this portal itself, not for another app. */
  toPortal: boolean;
  /** Where realm-api redeems the ticket of a finished sign-in. */
  completionUrl: string;
  /** A provider login already succeeded and the account owes its 2FA code. */
  secondFactorPending: boolean;
  /** Shown above the form, e.g. after a provider login failed. */
  notice?: string;
};

/** Hears from a provider sign-in that ran in a popup; returns where to go once it succeeded. */
function usePopupSignIn(authRequestId: string, completionUrl: string) {
  const router = useRouter();
  const [redirectUrl, setRedirectUrl] = useState<string | null>(null);

  useEffect(() => {
    const channel = new BroadcastChannel(POPUP_CHANNEL);
    channel.onmessage = ({ data }: MessageEvent<PopupMessage>) => {
      if (data.type !== "result" || data.authRequestId !== authRequestId)
        return;
      channel.postMessage({
        type: "received",
        authRequestId,
      } satisfies PopupMessage);
      const url = nextStepUrl(data, completionUrl);
      if (data.ticket) setRedirectUrl(url);
      else
        startTransition(() => {
          router.replace(url);
          router.refresh();
        });
    };
    return () => channel.close();
  }, [authRequestId, completionUrl, router]);

  return redirectUrl;
}

/** Phones show popups as tabs, so the sign-in stays in the same window there. */
const prefersPopup = () => window.matchMedia("(pointer: fine)").matches;

function SecondFactorForm({
  authRequestId,
  toPortal,
}: Pick<Props, "authRequestId" | "toPortal">) {
  const [state, action, pending] = useActionState<SignInState, FormData>(
    verifySecondFactor,
    { step: "2fa" },
  );
  const busy = pending || Boolean(state.redirectUrl);
  const [useRecovery, setUseRecovery] = useState(false);
  const [otp, setOtp] = useState("");

  return (
    <div>
      <AuthHeading title="Two-factor check">
        {useRecovery
          ? "Enter one of the recovery codes you saved when you turned on 2FA."
          : "Enter the 6-digit code from your authenticator app."}
      </AuthHeading>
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
            size="lg"
            disabled={busy || (!useRecovery && otp.length !== 6)}
          >
            {busy ? (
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
      {state.redirectUrl ? (
        <LeaveWithKey href={state.redirectUrl} toPortal={toPortal} />
      ) : null}
    </div>
  );
}

export function SignInForm({
  authRequestId,
  clientName,
  loginHint,
  requiresMfa,
  providers,
  toPortal,
  completionUrl,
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

  const popupRedirectUrl = usePopupSignIn(authRequestId, completionUrl);
  const redirectUrl = state.redirectUrl ?? popupRedirectUrl;
  const busy = pending || Boolean(redirectUrl);

  // Separate keys, so moving on to the code slides one step out and the next one in
  if (state.step === "2fa")
    return (
      <ViewTransition key="2fa" enter="nav-forward" default="none">
        <SecondFactorForm authRequestId={authRequestId} toPortal={toPortal} />
      </ViewTransition>
    );

  return (
    <ViewTransition
      key="password"
      enter={{ "nav-back": "nav-back", default: "none" }}
      exit="nav-forward"
      default="none"
    >
      <div>
        <AuthHeading title="Sign in">
          to continue to{" "}
          <span className="font-medium text-foreground">{clientName}</span>
          {requiresMfa
            ? ". This app requires two-factor authentication."
            : null}
        </AuthHeading>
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
            <Button type="submit" size="lg" disabled={busy}>
              Continue
              {busy ? (
                <Loader2 className="animate-spin" aria-hidden />
              ) : (
                <ArrowRight aria-hidden />
              )}
            </Button>
          </FieldGroup>
        </form>
        {redirectUrl ? (
          <LeaveWithKey href={redirectUrl} toPortal={toPortal} />
        ) : null}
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
                  onClick={(event) => {
                    const plain = !(
                      event.ctrlKey ||
                      event.metaKey ||
                      event.shiftKey
                    );
                    // A blocked popup leaves the link to open in this window
                    if (
                      plain &&
                      prefersPopup() &&
                      openPopup(`${p.href}&display=popup`)
                    )
                      event.preventDefault();
                  }}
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
        <p className="mt-8 text-center text-sm text-muted-foreground">
          New to Realm?{" "}
          <Link
            href={`/register?authRequestID=${encodeURIComponent(authRequestId)}`}
            transitionTypes={["nav-forward"]}
            className="font-medium text-foreground underline-offset-4 hover:underline"
          >
            Create an account
          </Link>
        </p>
      </div>
    </ViewTransition>
  );
}
