import type { Metadata } from "next";
import { ViewTransition } from "react";
import {
  createAssignment,
  createOverride,
  deleteAssignment,
  deleteOverride,
  simulate,
} from "@/app/(portal)/admin/actions";
import { ActionForm } from "@/components/action-form";
import { Avatar } from "@/components/avatar";
import { LoadError, Page, Section } from "@/components/page";
import { Badge } from "@/components/ui/badge";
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
import { pictureUrl } from "@/lib/account";
import {
  type Assignment,
  adminApi,
  asSubject,
  type Override,
  portalAbility,
  type Role,
  type UserSummary,
} from "@/lib/admin-api";

export const metadata: Metadata = { title: "User access" };

const selectClass =
  "h-9 w-full rounded-md border border-input bg-transparent px-2.5 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 dark:bg-input/30";

const anchorClass =
  "text-muted-foreground underline underline-offset-4 hover:text-foreground";

const formatDate = (value: string | null) =>
  value
    ? new Date(value).toISOString().slice(0, 16).replace("T", " ")
    : "Never";

const back = { href: "/admin/users", label: "Users" };

export default async function UserAccessPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [ability, access, roles] = await Promise.all([
    portalAbility(),
    adminApi<{
      user: UserSummary;
      assignments: Assignment[];
      overrides: Override[];
    }>(`/users/${encodeURIComponent(id)}`),
    adminApi<{ roles: Role[] }>("/roles"),
  ]);
  if (!access.ok)
    return (
      <Page title="User access" back={back}>
        <LoadError>{access.error}</LoadError>
      </Page>
    );
  const { user, assignments, overrides } = access.data;
  const assignable = (roles.ok ? roles.data.roles : []).filter(
    (role) =>
      !role.key.startsWith("legacy:") &&
      ability.can(
        "create",
        asSubject("portal:RoleAssignment", {
          userId: id,
          roleKey: role.key,
          roleClientId: role.client_id,
          roleIsSystem: role.is_system,
        }),
      ),
  );
  const canAddOverride = ability.can(
    "create",
    asSubject("portal:UserOverride", { userId: id }),
  );
  const canSimulate = ability.can("simulate", asSubject("portal:User", { id }));

  return (
    <Page
      back={back}
      title={
        <span className="flex items-center gap-4">
          <ViewTransition name={`user-${user.id}`} share="morph" default="none">
            <Avatar
              name={user.full_name || user.username}
              url={pictureUrl(user.avatar_url)}
              className="size-14 rounded-lg text-xl sm:size-16"
            />
          </ViewTransition>
          <span className="min-w-0">{user.full_name}</span>
        </span>
      }
      description={
        <dl className="flex flex-wrap gap-x-8 gap-y-2 text-sm">
          {[
            ["Username", `@${user.username}`],
            ["Email", user.email],
            ["Account ID", user.id],
          ].map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd className="break-all text-foreground">{value}</dd>
            </div>
          ))}
        </dl>
      }
    >
      <nav
        aria-label="On this page"
        className="mb-6 flex flex-wrap gap-x-6 gap-y-2 text-sm"
      >
        <a href="#roles" className={anchorClass}>
          Roles
        </a>
        <a href="#overrides" className={anchorClass}>
          Overrides
        </a>
        {canSimulate ? (
          <a href="#check" className={anchorClass}>
            Check access
          </a>
        ) : null}
      </nav>

      <Section
        id="roles"
        title="Roles"
        description='Assignments marked "mirrored" come from the legacy admin list and change there.'
      >
        <div className="flex flex-col gap-10">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Role</TableHead>
                <TableHead>App</TableHead>
                <TableHead>Scope</TableHead>
                <TableHead>Expires (UTC)</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {assignments.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-muted-foreground">
                    No roles.
                  </TableCell>
                </TableRow>
              ) : null}
              {assignments.map((a) => {
                const mirrored = a.role_is_system && !a.created_by;
                const removable =
                  !mirrored &&
                  ability.can(
                    "delete",
                    asSubject("portal:RoleAssignment", {
                      userId: a.user_id,
                      roleKey: a.role_key,
                      roleClientId: a.role_client_id,
                      roleIsSystem: a.role_is_system,
                    }),
                  );
                return (
                  <TableRow key={a.id}>
                    <TableCell>
                      <span className="font-mono text-xs">{a.role_key}</span>
                      {mirrored ? (
                        <Badge variant="secondary" className="ml-2">
                          mirrored
                        </Badge>
                      ) : null}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {a.role_client_id ?? "All apps"}
                    </TableCell>
                    <TableCell className="font-mono text-xs">
                      {a.scope ? JSON.stringify(a.scope) : "Everything"}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {formatDate(a.expires_at)}
                    </TableCell>
                    <TableCell className="text-right">
                      {removable ? (
                        <ActionForm
                          action={deleteAssignment}
                          hidden={{ id: a.id, user_id: a.user_id }}
                          submitLabel="Remove"
                          variant="outline"
                          inline
                        />
                      ) : null}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>

          {assignable.length > 0 ? (
            <ActionForm
              action={createAssignment}
              hidden={{ user_id: id }}
              submitLabel="Assign role"
            >
              <FieldGroup>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field>
                    <FieldLabel htmlFor="role_id">Role</FieldLabel>
                    <select
                      id="role_id"
                      name="role_id"
                      className={selectClass}
                      required
                    >
                      {assignable.map((role) => (
                        <option key={role.id} value={role.id}>
                          {role.key} ({role.client_id ?? "all apps"})
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field>
                    <FieldLabel htmlFor="expires_at">
                      Expires (UTC, optional)
                    </FieldLabel>
                    <Input
                      id="expires_at"
                      name="expires_at"
                      type="datetime-local"
                    />
                  </Field>
                </div>
                <Field>
                  <FieldLabel htmlFor="scope">
                    Scope (optional JSON conditions)
                  </FieldLabel>
                  <Textarea
                    id="scope"
                    name="scope"
                    rows={2}
                    className="font-mono text-xs"
                    placeholder='{ "tags": "go" }'
                  />
                  <FieldDescription>
                    Narrows every rule of the role to matching resources.
                  </FieldDescription>
                </Field>
              </FieldGroup>
            </ActionForm>
          ) : null}
        </div>
      </Section>

      <Section
        id="overrides"
        title="Overrides"
        description="Rules granted or revoked for this user alone. They outrank roles, and a deny always beats an allow."
      >
        <div className="flex flex-col gap-10">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Effect</TableHead>
                <TableHead>App</TableHead>
                <TableHead>Rule</TableHead>
                <TableHead>Reason</TableHead>
                <TableHead>Expires (UTC)</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {overrides.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-muted-foreground">
                    No overrides.
                  </TableCell>
                </TableRow>
              ) : null}
              {overrides.map((o) => (
                <TableRow key={o.id}>
                  <TableCell>
                    <Badge
                      variant={
                        o.effect === "deny" ? "destructive" : "secondary"
                      }
                    >
                      {o.effect}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {o.client_id ?? "All apps"}
                  </TableCell>
                  <TableCell className="font-mono text-xs">
                    {JSON.stringify(o.rule)}
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {o.reason}
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {formatDate(o.expires_at)}
                  </TableCell>
                  <TableCell className="text-right">
                    {ability.can(
                      "delete",
                      asSubject("portal:UserOverride", {
                        userId: o.user_id,
                        effect: o.effect,
                        clientId: o.client_id,
                      }),
                    ) ? (
                      <ActionForm
                        action={deleteOverride}
                        hidden={{ id: o.id, user_id: o.user_id }}
                        submitLabel="Remove"
                        variant="outline"
                        inline
                      />
                    ) : null}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          {canAddOverride ? (
            <ActionForm
              action={createOverride}
              hidden={{ user_id: id }}
              submitLabel="Add override"
            >
              <FieldGroup>
                <div className="grid gap-4 sm:grid-cols-3">
                  <Field>
                    <FieldLabel htmlFor="effect">Effect</FieldLabel>
                    <select
                      id="effect"
                      name="effect"
                      className={selectClass}
                      defaultValue="deny"
                    >
                      <option value="deny">Deny</option>
                      <option value="allow">Allow</option>
                    </select>
                  </Field>
                  <Field>
                    <FieldLabel htmlFor="override_client_id">
                      App (client id)
                    </FieldLabel>
                    <Input
                      id="override_client_id"
                      name="client_id"
                      placeholder="Empty for all apps"
                    />
                  </Field>
                  <Field>
                    <FieldLabel htmlFor="override_expires_at">
                      Expires (UTC, optional)
                    </FieldLabel>
                    <Input
                      id="override_expires_at"
                      name="expires_at"
                      type="datetime-local"
                    />
                  </Field>
                </div>
                <Field>
                  <FieldLabel htmlFor="rule">Rule (JSON)</FieldLabel>
                  <Textarea
                    id="rule"
                    name="rule"
                    rows={3}
                    className="font-mono text-xs"
                    defaultValue='{ "action": "publish", "subject": "hq:Post" }'
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="reason">Reason</FieldLabel>
                  <Input
                    id="reason"
                    name="reason"
                    placeholder="Shown to the user when this denies an action"
                  />
                </Field>
              </FieldGroup>
            </ActionForm>
          ) : null}
        </div>
      </Section>

      {canSimulate ? (
        <Section
          id="check"
          title="Check access"
          description="Tests one action against this user's compiled rules, exactly as realm-api evaluates it."
        >
          <div>
            <ActionForm
              action={simulate}
              hidden={{ user_id: id }}
              submitLabel="Check"
            >
              <FieldGroup>
                <div className="grid gap-4 sm:grid-cols-4">
                  <Field>
                    <FieldLabel htmlFor="sim_client_id">App</FieldLabel>
                    <Input
                      id="sim_client_id"
                      name="client_id"
                      placeholder="realm-hq"
                    />
                  </Field>
                  <Field>
                    <FieldLabel htmlFor="action">Action</FieldLabel>
                    <Input
                      id="action"
                      name="action"
                      placeholder="update"
                      required
                    />
                  </Field>
                  <Field>
                    <FieldLabel htmlFor="subject">Subject</FieldLabel>
                    <Input
                      id="subject"
                      name="subject"
                      placeholder="hq:Post"
                      required
                    />
                  </Field>
                  <Field>
                    <FieldLabel htmlFor="field">Field (optional)</FieldLabel>
                    <Input id="field" name="field" placeholder="title" />
                  </Field>
                </div>
                <Field>
                  <FieldLabel htmlFor="object">
                    Object (optional JSON)
                  </FieldLabel>
                  <Textarea
                    id="object"
                    name="object"
                    rows={2}
                    className="font-mono text-xs"
                    placeholder={`{ "authorId": "${id}" }`}
                  />
                  <FieldDescription>
                    Leave empty to check the type as a whole.
                  </FieldDescription>
                </Field>
              </FieldGroup>
            </ActionForm>
          </div>
        </Section>
      ) : null}
    </Page>
  );
}
