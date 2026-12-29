import type { Metadata } from "next";
import { ActionForm } from "@/components/action-form";
import { Key } from "@/components/key-cut";
import { GitHubLogo, GoogleLogo } from "@/components/logos/providers";
import { LoadError, Page, Section } from "@/components/page";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { type Account, accountApi, pictureUrl } from "@/lib/account";
import { providerLabels } from "@/lib/providers";
import {
  changePassword,
  connectProvider,
  disconnectProvider,
  updateProfile,
} from "./actions";
import { DeleteAccount } from "./delete-account";
import { LinkNotice } from "./link-notice";
import { Picture } from "./picture";
import { TwoFactor } from "./two-factor";

export const metadata: Metadata = { title: "Your account" };

const providers = [
  { id: "google", Logo: GoogleLogo },
  { id: "github", Logo: GitHubLogo },
] as const;

const linkErrors: Record<string, string> = {
  already_linked: "That account is already connected to another Realm account.",
  link_expired: "Connecting took too long. Try again.",
};

/** realm-api sends the browser back here with the outcome of connecting a provider. */
function linkOutcome({ linked, error }: { linked?: string; error?: string }) {
  if (linked && Object.hasOwn(providerLabels, linked))
    return { error: false, text: `${providerLabels[linked]} is connected.` };
  if (error)
    return {
      error: true,
      text: Object.hasOwn(linkErrors, error)
        ? linkErrors[error]
        : "The account could not be connected. Try again.",
    };
  return null;
}

const date = new Intl.DateTimeFormat("en-US", {
  dateStyle: "long",
  timeZone: "UTC",
});

function SessionSection() {
  return (
    <Section
      title="Session"
      description="Signing out ends your session in every Realm app that uses it."
    >
      <form action="/auth/sign-out" method="post">
        <Button type="submit" variant="outline">
          Sign out
        </Button>
      </form>
    </Section>
  );
}

export default async function AccountPage({
  searchParams,
}: {
  searchParams: Promise<{ linked?: string; error?: string; switched?: string }>;
}) {
  const [result, params] = await Promise.all([
    accountApi<{ user: Account }>("/me"),
    searchParams,
  ]);
  if (!result.ok)
    return (
      <Page title="Your account">
        <div className="mb-10">
          <LoadError>
            Your account could not be loaded: {result.error}
          </LoadError>
        </div>
        <SessionSection />
      </Page>
    );

  const { user } = result.data;
  const outcome = params.switched
    ? {
        error: true,
        text: `You signed in to a different account and are now using ${user.username}. Nothing was changed. To go back, sign out and sign in to the other account.`,
      }
    : linkOutcome(params);
  const picture = pictureUrl(user.avatar_url);
  const suggestions = (user.connected_accounts ?? []).flatMap((account) => {
    const url = pictureUrl(account.avatar_url);
    const label = providerLabels[account.provider];
    return url && label && url !== picture ? [{ label, url }] : [];
  });
  const facts: [string, string][] = [
    ["Email", user.email],
    ["Member since", date.format(new Date(user.created_at))],
    ["Account ID", user.id],
  ];

  return (
    <Page
      title={user.full_name || user.username}
      description="One key for every Realm app. Its teeth are cut from your account ID."
    >
      <Key seed={user.id} className="mb-12 max-w-xl" />
      {outcome ? (
        <LinkNotice error={outcome.error}>{outcome.text}</LinkNotice>
      ) : null}

      <Section
        title="Profile"
        description="What people see in every Realm app."
      >
        <div className="flex flex-col gap-8">
          <Picture
            name={user.full_name || user.username}
            url={picture}
            suggestions={suggestions}
          />
          <ActionForm
            action={updateProfile}
            submitLabel="Save profile"
            className="max-w-md gap-6"
          >
            <Field>
              <FieldLabel htmlFor="name">Name</FieldLabel>
              <Input
                id="name"
                name="name"
                autoComplete="name"
                defaultValue={user.full_name}
                minLength={2}
                maxLength={100}
                required
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="username">Username</FieldLabel>
              <Input
                id="username"
                name="username"
                autoComplete="username"
                autoCapitalize="none"
                defaultValue={user.username}
                pattern="[A-Za-z0-9_]{3,30}"
                title="3 to 30 letters, numbers or underscores"
                required
              />
              <FieldDescription>
                3 to 30 letters, numbers or underscores.
              </FieldDescription>
            </Field>
          </ActionForm>
          <dl className="divide-y border-t text-sm">
            {facts.map(([label, value]) => (
              <div
                key={label}
                className="grid gap-x-4 gap-y-0.5 py-3 sm:grid-cols-[8rem_1fr]"
              >
                <dt className="text-muted-foreground">{label}</dt>
                <dd className="font-medium break-all">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </Section>

      <Section
        id="password"
        title="Password"
        description={
          user.has_password
            ? "Signs you in with your username or email."
            : "You sign in with a connected account. Set a password to sign in with your username or email too."
        }
      >
        {/* A new key empties the form once the first password is set */}
        <ActionForm
          key={String(user.has_password)}
          action={changePassword}
          submitLabel={user.has_password ? "Change password" : "Set password"}
          className="max-w-md gap-6"
        >
          {user.has_password ? (
            <Field>
              <FieldLabel htmlFor="current_password">
                Current password
              </FieldLabel>
              <Input
                id="current_password"
                name="current_password"
                type="password"
                autoComplete="current-password"
                required
              />
            </Field>
          ) : null}
          <Field>
            <FieldLabel htmlFor="new_password">New password</FieldLabel>
            <Input
              id="new_password"
              name="new_password"
              type="password"
              autoComplete="new-password"
              minLength={8}
              maxLength={72}
              required
            />
            <FieldDescription>At least 8 characters.</FieldDescription>
          </Field>
          <Field>
            <FieldLabel htmlFor="repeat_password">
              Repeat new password
            </FieldLabel>
            <Input
              id="repeat_password"
              name="repeat_password"
              type="password"
              autoComplete="new-password"
              required
            />
          </Field>
        </ActionForm>
      </Section>

      <Section
        id="two-factor"
        title="Two-factor authentication"
        description="Asks for a code from your phone after your password. Turning it on or off signs out your other devices."
      >
        <TwoFactor
          enabled={user.two_factor_enabled}
          hasPassword={user.has_password}
        />
      </Section>

      <Section
        id="connections"
        title="Connected accounts"
        description="Other ways to sign in to this account."
      >
        <ul className="-my-3 divide-y">
          {providers.map(({ id, Logo }) => {
            const connected = user.connected_providers.includes(id);
            const email = user.connected_accounts?.find(
              (account) => account.provider === id,
            )?.email;
            return (
              <li
                key={id}
                className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3"
              >
                <Logo className="size-5 shrink-0" />
                <div className="min-w-0 flex-1 text-sm">
                  <p className="font-medium">{providerLabels[id]}</p>
                  <p className="truncate text-muted-foreground">
                    {connected ? email || "Connected" : "Not connected"}
                  </p>
                </div>
                <ActionForm
                  key={String(connected)}
                  action={connected ? disconnectProvider : connectProvider}
                  hidden={{ provider: id }}
                  submitLabel={connected ? "Disconnect" : "Connect"}
                  variant="outline"
                  confirmation={
                    connected
                      ? `Stop signing in with ${providerLabels[id]}?`
                      : undefined
                  }
                  inline
                />
              </li>
            );
          })}
        </ul>
      </Section>

      <SessionSection />

      <Section
        id="delete"
        title="Delete account"
        description="Removes your account from every Realm app."
      >
        <DeleteAccount
          username={user.username}
          proof={
            user.has_password
              ? "password"
              : user.two_factor_enabled
                ? "code"
                : null
          }
        />
      </Section>
    </Page>
  );
}
