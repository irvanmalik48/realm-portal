import { afterEach, describe, expect, it, vi } from "vitest";
import { userApi } from "./user-api";

const visitor = vi.hoisted(() => ({ headers: new Headers() }));

vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({ headers: async () => visitor.headers }));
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

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  visitor.headers = new Headers();
});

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

  const sent = async () => {
    await ask(200, "{}");
    return new Headers(vi.mocked(fetch).mock.calls[0][1]?.headers);
  };

  it("names the visitor beside the user's own token", async () => {
    vi.stubEnv("VERCEL", "1");
    visitor.headers = new Headers({ "x-vercel-forwarded-for": "203.0.113.7" });
    const headers = await sent();
    expect(headers.get("Authorization")).toBe("Bearer token");
    expect(headers.get("X-Realm-Client-IP")).toBe("203.0.113.7");
    expect(headers.get("X-Realm-Client-Auth")).toBe(
      `Basic ${btoa("portal:test-secret")}`,
    );
  });

  it("leaves the visitor out when the address is not known", async () => {
    const headers = await sent();
    expect(headers.get("Authorization")).toBe("Bearer token");
    expect(headers.has("X-Realm-Client-IP")).toBe(false);
    expect(headers.has("X-Realm-Client-Auth")).toBe(false);
  });

  it("leads to the sign-in once the session has ended", async () => {
    await expect(ask(401, "{}")).rejects.toThrow("to sign-in");
  });
});
