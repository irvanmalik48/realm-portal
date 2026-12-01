import type { Metadata } from "next";
import Link from "next/link";
import { createRole } from "@/app/admin/actions";
import { ActionForm } from "@/components/action-form";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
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
  if (!result.ok)
    return <p className="text-sm text-destructive">{result.error}</p>;
  const roles = result.data.roles;

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardHeader>
          <CardTitle>Roles</CardTitle>
          <CardDescription>
            A role is an ordered list of CASL rules. Realm-wide roles apply in
            every app; app roles only in their app. Later rules win, and user
            overrides and guardrails come after every role.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Key</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>App</TableHead>
                <TableHead className="text-right">Rules</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {roles.map((role) => (
                <TableRow key={role.id}>
                  <TableCell className="font-mono text-xs">
                    <Link
                      href={`/admin/roles/${role.id}`}
                      className="hover:underline"
                    >
                      {role.key}
                    </Link>
                    {role.is_system ? (
                      <Badge variant="secondary" className="ml-2">
                        system
                      </Badge>
                    ) : null}
                  </TableCell>
                  <TableCell>{role.name}</TableCell>
                  <TableCell className="text-muted-foreground">
                    {role.client_id ?? "All apps"}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {role.rules.length}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {ability.can("create", "portal:Role") ? (
        <Card>
          <CardHeader>
            <CardTitle>New role</CardTitle>
            <CardDescription>
              Rules are checked against the operators realm-api supports before
              they are saved.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ActionForm action={createRole} submitLabel="Create role">
              <FieldGroup>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field>
                    <FieldLabel htmlFor="key">Key</FieldLabel>
                    <Input
                      id="key"
                      name="key"
                      placeholder="hq:editor"
                      required
                    />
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
                    <Input
                      id="name"
                      name="name"
                      placeholder="Editor"
                      required
                    />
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
                    the signed-in user. Supported operators: $eq, $ne, $in,
                    $nin, $all, $gt, $gte, $lt, $lte, $exists, $size,
                    $elemMatch.
                  </FieldDescription>
                </Field>
              </FieldGroup>
            </ActionForm>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
