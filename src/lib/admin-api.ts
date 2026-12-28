import "server-only";

import { subject } from "@casl/ability";
import { cache } from "react";
import { env } from "@/env";
import { type AppAbility, buildAbility, type Rule } from "@/lib/authz/rules";
import { requireSession } from "@/lib/current-session";

// Server-side client for realm-api's permission admin API. Calls carry the signed-in
// user's access token, and realm-api checks every call against that user's own rules;
// the ability built here only decides what the UI offers.

export type Role = {
  id: string;
  key: string;
  client_id: string | null;
  name: string;
  description: string;
  rules: Rule[];
  is_system: boolean;
  created_at: string;
  updated_at: string;
};

export type Assignment = {
  id: string;
  user_id: string;
  role_id: string;
  role_key: string;
  role_name: string;
  role_client_id: string | null;
  role_is_system: boolean;
  scope: Record<string, unknown> | null;
  expires_at: string | null;
  created_by: string | null;
  created_at: string;
};

export type Override = {
  id: string;
  user_id: string;
  client_id: string | null;
  effect: "allow" | "deny";
  rule: Rule;
  reason: string;
  expires_at: string | null;
  created_at: string;
};

export type UserSummary = {
  id: string;
  email: string;
  username: string;
  full_name: string;
  is_active: boolean;
  two_factor_enabled: boolean;
};

export type AuditEntry = {
  id: string;
  actor_id: string | null;
  actor_name: string | null;
  action: string;
  target_type: string;
  target_id: string;
  details: Record<string, unknown>;
  created_at: string;
};

export type ApiResult<T> =
  | { ok: true; data: T }
  | { ok: false; status: number; error: string };

export async function adminApi<T>(
  path: string,
  init?: RequestInit,
): Promise<ApiResult<T>> {
  const session = await requireSession("/admin");
  let response: Response;
  try {
    // The status is checked right after the error message is read
    // react-doctor-disable-next-line react-doctor/no-fetch-response-used-without-status-check
    response = await fetch(`${env.OIDC_ISSUER}/v1/authz${path}`, {
      ...init,
      cache: "no-store",
      headers: {
        Authorization: `Bearer ${session.accessToken}`,
        "Content-Type": "application/json",
        ...init?.headers,
      },
    });
  } catch {
    return { ok: false, status: 503, error: "realm-api is unreachable" };
  }
  const body = (await response.json().catch(() => ({}))) as T & {
    error?: string;
  };
  if (!response.ok) {
    return {
      ok: false,
      status: response.status,
      error: body.error ?? `Request failed (${response.status})`,
    };
  }
  return { ok: true, data: body };
}

/** The signed-in user's ability in the portal, fetched once per request. */
export const portalAbility = cache(async (): Promise<AppAbility> => {
  const result = await adminApi<{ rules: Rule[] }>(
    `/ability?client_id=${encodeURIComponent(env.PORTAL_CLIENT_ID)}`,
  );
  return buildAbility(result.ok ? result.data.rules : []);
});

/** Wraps attributes as a CASL subject of the given type, matching realm-api's checks. */
export const asSubject = (type: string, attrs: Record<string, unknown>) =>
  subject(type, { ...attrs });
