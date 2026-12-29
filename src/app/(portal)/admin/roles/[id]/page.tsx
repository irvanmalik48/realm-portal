import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ViewTransition } from "react";
import { deleteRole, updateRole } from "@/app/(portal)/admin/actions";
import { ActionForm } from "@/components/action-form";
import { LoadError, Page, Section } from "@/components/page";
import { Badge } from "@/components/ui/badge";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { adminApi, asSubject, portalAbility, type Role } from "@/lib/admin-api";

export const metadata: Metadata = { title: "Role" };

const back = { href: "/admin/roles", label: "Roles" };

export default async function RolePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const [{ id }, ability, result] = await Promise.all([
    params,
    portalAbility(),
    adminApi<{ roles: Role[] }>("/roles"),
  ]);
  if (!result.ok)
    return (
      <Page title="Role" back={back}>
        <LoadError>{result.error}</LoadError>
      </Page>
    );
  const role = result.data.roles.find((r) => r.id === id);
  if (!role) notFound();

  const target = asSubject("portal:Role", {
    id: role.id,
    key: role.key,
    clientId: role.client_id,
    isSystem: role.is_system,
  });
  const editable = !role.is_system && ability.can("update", target);
  const deletable = !role.is_system && ability.can("delete", target);
  const rulesJSON = JSON.stringify(role.rules, null, 2);

  return (
    <Page
      back={back}
      title={
        <ViewTransition name={`role-${role.id}`} share="morph" default="none">
          <span className="inline-block">{role.name}</span>
        </ViewTransition>
      }
      description={
        <>
          <span className="flex flex-wrap items-center gap-2">
            <code className="font-mono text-sm">{role.key}</code>
            {role.is_system ? <Badge variant="secondary">System</Badge> : null}
          </span>
          {role.description && !editable ? (
            <span className="mt-2 block">{role.description}</span>
          ) : null}
        </>
      }
    >
      <Section
        title={editable ? "Definition" : "Rules"}
        description={`${
          role.client_id
            ? `Applies in ${role.client_id}.`
            : "Applies in every app."
        }${role.is_system ? " System roles are managed by realm-api and are read-only here." : ""}`}
      >
        {editable ? (
          <ActionForm
            action={updateRole}
            hidden={{ id: role.id }}
            submitLabel="Save changes"
          >
            <FieldGroup>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field>
                  <FieldLabel htmlFor="name">Name</FieldLabel>
                  <Input
                    id="name"
                    name="name"
                    defaultValue={role.name}
                    required
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="description">Description</FieldLabel>
                  <Input
                    id="description"
                    name="description"
                    defaultValue={role.description}
                  />
                </Field>
              </div>
              <Field>
                <FieldLabel htmlFor="rules">Rules (JSON)</FieldLabel>
                <Textarea
                  id="rules"
                  name="rules"
                  rows={14}
                  className="font-mono text-xs"
                  defaultValue={rulesJSON}
                />
              </Field>
            </FieldGroup>
          </ActionForm>
        ) : (
          <pre className="overflow-x-auto rounded-md bg-muted/60 p-4 font-mono text-xs leading-relaxed">
            {rulesJSON}
          </pre>
        )}
      </Section>
      {deletable ? (
        <Section
          title="Delete role"
          description="Everyone holding this role loses it immediately. This cannot be undone."
        >
          <ActionForm
            action={deleteRole}
            hidden={{ id: role.id }}
            submitLabel="Delete role"
            confirmation={`Delete the role ${role.key}? This cannot be undone.`}
            variant="destructive"
          />
        </Section>
      ) : null}
    </Page>
  );
}
