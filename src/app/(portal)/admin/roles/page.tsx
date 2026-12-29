import type { Metadata } from "next";
import Link from "next/link";
import { ViewTransition } from "react";
import { createRole } from "@/app/(portal)/admin/actions";
import { ActionForm } from "@/components/action-form";
import { LoadError, Page, Section } from "@/components/page";
import { Badge } from "@/components/ui/badge";
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { adminApi, portalAbility, type Role } from "@/lib/admin-api";

export const metadata: Metadata = { title: "Roles" };

// Written out so it is not mistaken for a template literal.
const userPlaceholder = ["$", "{user.id}"].join("");

const exampleRules = `[
  { "action": ["read", "create"], "subject": "hq:Post" },
  { "action": "update", "subject": "hq:Post", "fields": ["title", "body"], "conditions": { "authorId": "\${user.id}" } }
]`;

export default async function RolesPage() {
  const [ability, result] = await Promise.all([
    portalAbility(),
    adminApi<{ roles: Role[] }>("/roles"),
  ]);

  return (
    <Page
      title="Roles"
      description="A role is an ordered list of CASL rules. Realm-wide roles apply in every app; app roles only in their app. Later rules win, and user overrides and guardrails come after every role."
    >
      {!result.ok ? (
        <LoadError>{result.error}</LoadError>
      ) : (
        <ul className="mb-12 divide-y border-y">
          {result.data.roles.map((role) => (
            <li key={role.id}>
              <Link
                href={`/admin/roles/${role.id}`}
                transitionTypes={["nav-forward"]}
                className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-0.5 rounded-md py-3.5 text-sm outline-none hover:bg-muted/40 focus-visible:ring-3 focus-visible:ring-ring/50 sm:px-3 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_8rem_5rem]"
              >
                <span className="flex min-w-0 items-center gap-2">
                  <ViewTransition
                    name={`role-${role.id}`}
                    share="morph"
                    default="none"
                  >
                    <span className="truncate font-medium">{role.name}</span>
                  </ViewTransition>
                  {role.is_system ? (
                    <Badge variant="secondary">System</Badge>
                  ) : null}
                </span>
                <span className="col-start-1 truncate font-mono text-xs text-muted-foreground md:col-start-2">
                  {role.key}
                </span>
                <span className="col-start-2 row-start-1 text-right text-muted-foreground md:col-start-3 md:text-left">
                  {role.client_id ?? "All apps"}
                </span>
                <span className="col-start-2 text-right text-xs text-muted-foreground tabular-nums md:col-start-4 md:text-sm">
                  {role.rules.length}{" "}
                  {role.rules.length === 1 ? "rule" : "rules"}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}

      {result.ok && ability.can("create", "portal:Role") ? (
        <Section
          title="New role"
          description="Rules are checked against the operators realm-api supports before they are saved."
        >
          <ActionForm action={createRole} submitLabel="Create role">
            <FieldGroup>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field>
                  <FieldLabel htmlFor="key">Key</FieldLabel>
                  <Input id="key" name="key" placeholder="hq:editor" required />
                </Field>
                <Field>
                  <FieldLabel htmlFor="client_id">App (client id)</FieldLabel>
                  <Input
                    id="client_id"
                    name="client_id"
                    placeholder="Leave empty for all apps"
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="name">Name</FieldLabel>
                  <Input id="name" name="name" placeholder="Editor" required />
                </Field>
                <Field>
                  <FieldLabel htmlFor="description">Description</FieldLabel>
                  <Input id="description" name="description" />
                </Field>
              </div>
              <Field>
                <FieldLabel htmlFor="rules">Rules (JSON)</FieldLabel>
                <Textarea
                  id="rules"
                  name="rules"
                  rows={8}
                  className="font-mono text-xs"
                  defaultValue={exampleRules}
                />
                <FieldDescription>
                  Use <code className="font-mono">{userPlaceholder}</code> for
                  the signed-in user. Supported operators: $eq, $ne, $in, $nin,
                  $all, $gt, $gte, $lt, $lte, $exists, $size, $elemMatch.
                </FieldDescription>
              </Field>
            </FieldGroup>
          </ActionForm>
        </Section>
      ) : null}
    </Page>
  );
}
