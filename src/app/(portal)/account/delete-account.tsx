"use client";

import { useState } from "react";
import { ActionForm } from "@/components/action-form";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { deleteAccount } from "./actions";

export function DeleteAccount({
  username,
  proof,
}: {
  username: string;
  /** What shows it is really them, besides being signed in. */
  proof: "password" | "code" | null;
}) {
  const [open, setOpen] = useState(false);
  if (!open)
    return (
      <Button type="button" variant="outline" onClick={() => setOpen(true)}>
        Delete account
      </Button>
    );

  return (
    <div className="flex max-w-md flex-col gap-6">
      <p className="text-sm">
        This removes your profile, picture, connected accounts, reactions,
        pastes and notes, and your comments with the replies to them. It happens
        at once and cannot be undone.
      </p>
      <ActionForm
        action={deleteAccount}
        submitLabel="Delete my account"
        variant="destructive"
        className="gap-6"
      >
        <Field>
          <FieldLabel htmlFor="delete-username">
            Enter your username, {username}
          </FieldLabel>
          <Input
            id="delete-username"
            name="username"
            autoComplete="off"
            autoCapitalize="none"
            autoFocus
            required
          />
        </Field>
        {proof === "password" ? (
          <Field>
            <FieldLabel htmlFor="delete-password">Password</FieldLabel>
            <Input
              id="delete-password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
            />
          </Field>
        ) : null}
        {proof === "code" ? (
          <Field className="max-w-40">
            <FieldLabel htmlFor="delete-code">Authenticator code</FieldLabel>
            <Input
              id="delete-code"
              name="code"
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9]{6}"
              maxLength={6}
              title="The 6 digits your app shows"
              required
            />
          </Field>
        ) : null}
      </ActionForm>
      <Button
        type="button"
        variant="ghost"
        className="self-start"
        onClick={() => setOpen(false)}
      >
        Keep my account
      </Button>
    </div>
  );
}
