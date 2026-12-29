import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  changePassword,
  connectProvider,
  deleteAccount,
  disconnectProvider,
  enableTwoFactor,
  startTwoFactor,
} from "./actions";

const api = vi.hoisted(() => vi.fn());
const redirect = vi.hoisted(() => vi.fn());
vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/headers", () => ({ cookies: vi.fn() }));
vi.mock("next/navigation", () => ({ redirect }));
vi.mock("@/lib/account", () => ({ accountApi: api }));
let user = 0;
vi.mock("@/lib/current-session", () => ({
  requireSession: async () => ({ sub: `u${user}` }),
}));

const form = (values: Record<string, string>) => {
  const data = new FormData();
  for (const [name, value] of Object.entries(values)) data.set(name, value);
  return data;
};
const google = form({ provider: "google" });
const password = form({
  new_password: "a-secret",
  repeat_password: "a-secret",
});

const changes = [
  ["password", () => changePassword({}, password)],
  ["two-factor", () => startTwoFactor()],
  ["two-factor", () => enableTwoFactor("123456")],
  ["connections", () => connectProvider({}, google)],
  ["connections", () => disconnectProvider({}, google)],
  ["delete", () => deleteAccount({}, form({ username: "someone" }))],
] as const;

describe("a change that needs a recent sign-in", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    user += 1;
  });

  it.each(changes)("offers it for %s, and tries once", async (section, run) => {
    api.mockResolvedValue({
      ok: false,
      status: 403,
      error: "please sign in again",
      code: "reauth_required",
    });
    expect(await run()).toEqual({
      error: expect.stringContaining("sign in again"),
      signInAgain: section,
    });
    expect(api).toHaveBeenCalledTimes(1);
    expect(redirect).not.toHaveBeenCalled();
  });

  it.each(changes)("shows other errors for %s as they are", async (_, run) => {
    api.mockResolvedValue({ ok: false, status: 403, error: "not allowed" });
    expect(await run()).toEqual({ error: "Not allowed" });
  });
});
