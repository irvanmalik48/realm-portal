import { afterEach, describe, expect, it, vi } from "vitest";
import { userApi } from "./user-api";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/current-session", () => ({
  requireSession: async () => ({ sub: "u1", accessToken: "token" }),
  toSignIn: () => {
    throw new Error("to sign-in");
  },
}));

const ask = (status: number, body: string, headers = {}) => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => new Response(body, { status, headers })),
  );
  return userApi("/v1/auth/password", "/account", { method: "POST" });
};

afterEach(() => vi.unstubAllGlobals());

describe("userApi", () => {
  it("passes on the code of an error", async () => {
    const error = "please sign in again to confirm it is you, then retry";
    expect(
      await ask(
        403,
        JSON.stringify({ error, status: "error", code: "reauth_required" }),
      ),
    ).toEqual({ ok: false, status: 403, error, code: "reauth_required" });
  });

  it("works without a code", async () => {
    expect(await ask(403, '{"error":"Not allowed"}')).toEqual({
      ok: false,
      status: 403,
      error: "Not allowed",
      code: undefined,
    });
  });

  it("gives the reason and the wait after a 429", async () => {
    const answer = '{"error":"Too many account changes. Please try later."}';
    expect(await ask(429, answer, { "Retry-After": "90" })).toEqual({
      ok: false,
      status: 429,
      error: "Too many account changes. Try again in 2 minutes.",
    });
    expect(await ask(429, "busy")).toEqual({
      ok: false,
      status: 429,
      error: "Too many attempts. Wait a minute and try again.",
    });
  });

  it("leads to the sign-in once the session has ended", async () => {
    await expect(ask(401, "{}")).rejects.toThrow("to sign-in");
  });
});
