"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { adminApi } from "@/lib/admin-api";
import { buildAbility, InvalidRuleError, type Rule } from "@/lib/authz/rules";

export type ActionState = {
  error?: string;
  message?: string;
  simulation?: { allowed: boolean; rule: Rule | null; ruleCount: number };
};

const text = (form: FormData, name: string) => {
  const value = form.get(name);
  return typeof value === "string" ? value.trim() : "";
};

const optional = (form: FormData, name: string) => text(form, name) || null;

function parseJSON<T>(raw: string, label: string): T {
  try {
    return JSON.parse(raw) as T;
  } catch {
    throw new InvalidRuleError(`${label} is not valid JSON`);
  }
}

/** Catches the rule mistakes realm-api would reject, before the round trip. */
function checkRules(rules: unknown): Rule[] {
  if (!Array.isArray(rules))
    throw new InvalidRuleError("Rules must be a JSON array");
  buildAbility(rules as Rule[]);
  return rules as Rule[];
}

/** datetime-local inputs carry no zone; the form labels them as UTC. */
function dateOrNull(value: string): string | null {
  if (!value) return null;
  const date = new Date(
    /T\d{2}:\d{2}(?::\d{2})?$/.test(value) ? `${value}Z` : value,
  );
  // Falling back to "never expires" would grant more than was asked for
  if (Number.isNaN(date.getTime()))
    throw new InvalidRuleError("Expiry is not a valid date");
  return date.toISOString();
}

async function guard(fn: () => Promise<ActionState>): Promise<ActionState> {
  try {
    return await fn();
  } catch (error) {
    if (error instanceof InvalidRuleError) return { error: error.message };
    throw error;
  }
}

// ---- Roles ----

export async function createRole(
  _prev: ActionState,
  form: FormData,
): Promise<ActionState> {
  return guard(async () => {
    const rules = checkRules(parseJSON(text(form, "rules") || "[]", "Rules"));
    const result = await adminApi<{ role: { id: string } }>("/roles", {
      method: "POST",
      body: JSON.stringify({
        key: text(form, "key"),
        client_id: optional(form, "client_id"),
        name: text(form, "name"),
        description: text(form, "description"),
        rules,
      }),
    });
    if (!result.ok) return { error: result.error };
    revalidatePath("/admin/roles");
    redirect(`/admin/roles/${result.data.role.id}`);
  });
}

export async function updateRole(
  _prev: ActionState,
  form: FormData,
): Promise<ActionState> {
  return guard(async () => {
    const id = text(form, "id");
    const rules = checkRules(parseJSON(text(form, "rules") || "[]", "Rules"));
    const result = await adminApi(`/roles/${encodeURIComponent(id)}`, {
      method: "PUT",
      body: JSON.stringify({
        name: text(form, "name"),
        description: text(form, "description"),
        rules,
      }),
    });
    if (!result.ok) return { error: result.error };
    revalidatePath("/admin/roles");
    return {
      message:
        "Saved. Users holding this role get the new rules on their next request.",
    };
  });
}

export async function deleteRole(
  _prev: ActionState,
  form: FormData,
): Promise<ActionState> {
  const result = await adminApi(
    `/roles/${encodeURIComponent(text(form, "id"))}`,
    { method: "DELETE" },
  );
  if (!result.ok) return { error: result.error };
  revalidatePath("/admin/roles");
  redirect("/admin/roles");
}

// ---- Assignments and overrides ----

export async function createAssignment(
  _prev: ActionState,
  form: FormData,
): Promise<ActionState> {
  return guard(async () => {
    const userId = text(form, "user_id");
    const scopeRaw = text(form, "scope");
    const scope = scopeRaw
      ? parseJSON<Record<string, unknown>>(scopeRaw, "Scope")
      : null;
    if (scope)
      checkRules([{ action: "read", subject: "all", conditions: scope }]);
    const result = await adminApi("/assignments", {
      method: "POST",
      body: JSON.stringify({
        user_id: userId,
        role_id: text(form, "role_id"),
        scope,
        expires_at: dateOrNull(text(form, "expires_at")),
      }),
    });
    if (!result.ok) return { error: result.error };
    revalidatePath(`/admin/users/${userId}`);
    return { message: "Role assigned." };
  });
}

export async function deleteAssignment(
  _prev: ActionState,
  form: FormData,
): Promise<ActionState> {
  const result = await adminApi(
    `/assignments/${encodeURIComponent(text(form, "id"))}`,
    { method: "DELETE" },
  );
  if (!result.ok) return { error: result.error };
  revalidatePath(`/admin/users/${text(form, "user_id")}`);
  return { message: "Assignment removed." };
}

export async function createOverride(
  _prev: ActionState,
  form: FormData,
): Promise<ActionState> {
  return guard(async () => {
    const userId = text(form, "user_id");
    const rule = parseJSON<Rule>(text(form, "rule"), "Rule");
    checkRules([rule]);
    const result = await adminApi("/overrides", {
      method: "POST",
      body: JSON.stringify({
        user_id: userId,
        client_id: optional(form, "client_id"),
        effect: text(form, "effect"),
        rule,
        reason: text(form, "reason"),
        expires_at: dateOrNull(text(form, "expires_at")),
      }),
    });
    if (!result.ok) return { error: result.error };
    revalidatePath(`/admin/users/${userId}`);
    return { message: "Override added." };
  });
}

export async function deleteOverride(
  _prev: ActionState,
  form: FormData,
): Promise<ActionState> {
  const result = await adminApi(
    `/overrides/${encodeURIComponent(text(form, "id"))}`,
    { method: "DELETE" },
  );
  if (!result.ok) return { error: result.error };
  revalidatePath(`/admin/users/${text(form, "user_id")}`);
  return { message: "Override removed." };
}

// ---- Simulator ----

export async function simulate(
  _prev: ActionState,
  form: FormData,
): Promise<ActionState> {
  return guard(async () => {
    const objectRaw = text(form, "object");
    const result = await adminApi<{
      allowed: boolean;
      rule: Rule | null;
      rule_count: number;
    }>("/simulate", {
      method: "POST",
      body: JSON.stringify({
        user_id: text(form, "user_id"),
        client_id: text(form, "client_id"),
        action: text(form, "action"),
        subject: text(form, "subject"),
        field: text(form, "field"),
        object: objectRaw
          ? parseJSON<Record<string, unknown>>(objectRaw, "Object")
          : null,
      }),
    });
    if (!result.ok) return { error: result.error };
    return {
      simulation: {
        allowed: result.data.allowed,
        rule: result.data.rule,
        ruleCount: result.data.rule_count,
      },
    };
  });
}
