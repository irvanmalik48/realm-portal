import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { deleteRole, updateRole } from "@/app/admin/actions";
import { ActionForm } from "@/components/action-form";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { adminApi, asSubject, portalAbility, type Role } from "@/lib/admin-api";

export const metadata: Metadata = { title: "Role" };

export default async function RolePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [ability, result] = await Promise.all([
    portalAbility(),
    adminApi<{ roles: Role[] }>("/roles"),
  ]);
  if (!result.ok)
    return <p className="text-sm text-destructive">{result.error}</p>;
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
    <div className="flex flex-col gap-6">
      <Link
        href="/admin/roles"
        className="text-sm text-muted-foreground hover:underline"
      >
        Back to roles
      </Link>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <span className="font-mono">{role.key}</span>
            {role.is_system ? <Badge variant="secondary">system</Badge> : null}
          </CardTitle>
          <CardDescription>
            {role.client_id
              ? `Applies in ${role.client_id}.`
              : "Applies in every app."}{" "}
            {role.is_system
              ? "System roles are managed by realm-api and are read-only here."
              : null}
          </CardDescription>
        </CardHeader>
        <CardContent>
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
            <div className="flex flex-col gap-2 text-sm">
              <p>
                <span className="text-muted-foreground">Name:</span> {role.name}
              </p>
              {role.description ? (
                <p className="text-muted-foreground">{role.description}</p>
              ) : null}
              <pre className="overflow-x-auto rounded-md bg-muted p-3 font-mono text-xs">
                {rulesJSON}
              </pre>
            </div>
          )}
        </CardContent>
      </Card>
      {deletable ? (
        <Card>
          <CardHeader>
            <CardTitle>Delete role</CardTitle>
            <CardDescription>
              Everyone holding this role loses it immediately. This cannot be
              undone.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ActionForm
              action={deleteRole}
              hidden={{ id: role.id }}
              submitLabel="Delete role"
              confirmation={`Delete the role ${role.key}? This cannot be undone.`}
              variant="destructive"
            />
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
