"use client";

import { Loader2 } from "lucide-react";
import { useState, useTransition } from "react";
import { ActionForm } from "@/components/action-form";
import { PlainImage } from "@/components/plain-image";
import { SignInAgain } from "@/components/sign-in-again";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  type AccountState,
  disableTwoFactor,
  enableTwoFactor,
  startTwoFactor,
  type TwoFactorSetup,
} from "./actions";

function RecoveryCodes({
  codes,
  onDone,
}: {
  codes: string[];
  onDone: () => void;
}) {
  const [copied, setCopied] = useState(false);
  const text = codes.join("\n");
  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm">
        Two-factor authentication is on. Save these recovery codes now, because
        they are not shown again. Each one signs you in once if you lose your
        authenticator app.
      </p>
      <ul className="grid max-w-sm grid-cols-2 gap-x-6 gap-y-2 rounded-lg bg-muted p-4 font-mono text-sm">
        {codes.map((code) => (
          <li key={code}>{code}</li>
        ))}
      </ul>
      <div className="flex flex-wrap gap-2">
        <Button type="button" onClick={onDone}>
          I saved them
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={() =>
            navigator.clipboard.writeText(text).then(
              () => setCopied(true),
              () => setCopied(false),
            )
          }
        >
          {copied ? "Copied" : "Copy"}
        </Button>
        <Button
          variant="outline"
          nativeButton={false}
          render={
            <a
              href={`data:text/plain;charset=utf-8,${encodeURIComponent(`${text}\n`)}`}
              download="realm-recovery-codes.txt"
            />
          }
        >
          Download
        </Button>
      </div>
    </div>
  );
}

export function TwoFactor({
  enabled,
  hasPassword,
}: {
  enabled: boolean;
  hasPassword: boolean;
}) {
  const [setup, setSetup] = useState<TwoFactorSetup | null>(null);
  const [codes, setCodes] = useState<string[] | null>(null);
  const [refused, setRefused] = useState<AccountState>({});
  const [turningOff, setTurningOff] = useState(false);
  const [pending, startTransition] = useTransition();

  if (codes)
    return <RecoveryCodes codes={codes} onDone={() => setCodes(null)} />;

  if (enabled)
    return (
      <div className="flex flex-col items-start gap-4">
        <p className="text-sm">
          On. Signing in asks for a code from your authenticator app.
        </p>
        {turningOff ? (
          <ActionForm
            action={disableTwoFactor}
            submitLabel="Turn off"
            variant="destructive"
            className="w-full max-w-sm"
          >
            <Field>
              <FieldLabel htmlFor="proof">
                {hasPassword
                  ? "Password or authenticator code"
                  : "Authenticator code"}
              </FieldLabel>
              <Input
                id="proof"
                name="proof"
                type="password"
                autoComplete="off"
                autoFocus
                required
              />
            </Field>
          </ActionForm>
        ) : (
          <Button
            type="button"
            variant="outline"
            onClick={() => setTurningOff(true)}
          >
            Turn off
          </Button>
        )}
      </div>
    );

  const begin = () =>
    startTransition(async () => {
      const { setup, ...outcome } = await startTwoFactor();
      setRefused(outcome);
      setSetup(setup ?? null);
      setTurningOff(false);
    });

  const confirm = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const code = String(new FormData(event.currentTarget).get("code"));
    startTransition(async () => {
      const { recoveryCodes, ...outcome } = await enableTwoFactor(code);
      setRefused(outcome);
      if (!recoveryCodes) return;
      setCodes(recoveryCodes);
      setSetup(null);
    });
  };

  return (
    <div className="flex flex-col items-start gap-5">
      {refused.error ? (
        <Alert variant="destructive">
          <AlertDescription>{refused.error}</AlertDescription>
        </Alert>
      ) : null}
      {refused.signInAgain ? (
        <SignInAgain section={refused.signInAgain} />
      ) : null}
      {setup ? (
        <form
          onSubmit={confirm}
          className="flex w-full flex-col gap-6 sm:flex-row"
        >
          <PlainImage
            src={setup.qr_code}
            alt="QR code for your authenticator app"
            className="size-40 shrink-0 self-start rounded-lg bg-white"
          />
          <div className="flex min-w-0 flex-col gap-5">
            <p className="text-sm">
              Scan this with your authenticator app, or enter the key by hand:{" "}
              <code className="font-mono break-all">{setup.secret}</code>
            </p>
            <Field className="max-w-40">
              <FieldLabel htmlFor="totp">6-digit code</FieldLabel>
              <Input
                id="totp"
                name="code"
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9]{6}"
                maxLength={6}
                title="The 6 digits your app shows"
                autoFocus
                required
              />
            </Field>
            <div className="flex gap-2">
              <Button type="submit" disabled={pending}>
                {pending ? (
                  <Loader2 className="animate-spin" aria-hidden />
                ) : null}
                Turn on
              </Button>
              <Button
                type="button"
                variant="ghost"
                onClick={() => {
                  setSetup(null);
                  setRefused({});
                }}
              >
                Cancel
              </Button>
            </div>
          </div>
        </form>
      ) : (
        <Field>
          <FieldDescription>Off.</FieldDescription>
          <div>
            <Button
              type="button"
              variant="outline"
              disabled={pending}
              onClick={begin}
            >
              {pending ? (
                <Loader2 className="animate-spin" aria-hidden />
              ) : null}
              Set up
            </Button>
          </div>
        </Field>
      )}
    </div>
  );
}
