import "server-only";

import { env } from "@/env";
import { userApi } from "@/lib/user-api";

export type Account = {
  id: string;
  email: string;
  username: string;
  full_name: string;
  avatar_url?: string | null;
  has_password: boolean;
  two_factor_enabled: boolean;
  connected_providers: string[];
  connected_accounts?: {
    provider: string;
    email?: string | null;
    avatar_url?: string | null;
  }[];
  created_at: string;
};

export const accountApi = <T>(path: string, init?: RequestInit) =>
  userApi<T>(`/v1/auth${path}`, "/account", init);

/** Pictures uploaded in the past were saved as paths on realm-api. */
export const pictureUrl = (url?: string | null) =>
  url?.startsWith("/") ? `${env.OIDC_ISSUER}${url}` : url || null;
