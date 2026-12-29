import { afterEach, describe, expect, it, vi } from "vitest";
import {
  getLoginRequest,
  loginErrorMessage,
  registerAccount,
  submitPassword,
  submitSecondFactor,
} from "./realm-api";

const visitor = vi.hoisted(() => ({ headers: new Headers() }));

vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({ headers: async () => visitor.headers }));

const answer = (status: number, body: unknown, headers = {}) =>
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => new Response(JSON.stringify(body), { status, headers })),
  );
const signIn = () => submitPassword("r1", "someone", "password");

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  visitor.headers = new Headers();
});

describe("sign-in answers", () => {
  it("follows only realm-api's completion step", async () => {
    const good = "https://api.example/oidc/login/complete?ticket=t";
    answer(200, { status: "complete", redirect_url: good });
    expect(await signIn()).toEqual({ status: "complete", redirect_url: good });

    for (const redirect_url of [undefined, "https://other.example/"]) {
      answer(200, { status: "complete", redirect_url });
      expect(await signIn()).toMatchObject({ status: "error" });
    }
  });

  it("says how long to wait after a 429", async () => {
    answer(429, { status: "error" }, { "Retry-After": "42" });
    expect(await signIn()).toEqual({
      status: "error",
      error: "Too many attempts. Try again in 42 seconds.",
    });
    expect(await getLoginRequest("r1")).toBe("unavailable");
  });

  it("gives the reason and the wait when sign-up is limited", async () => {
    answer(
      429,
      { error: "Too many authentication attempts. Please try again later." },
      { "Retry-After": "120" },
    );
    expect(
      await registerAccount({
        full_name: "A",
        username: "a",
        email: "a",
        password: "p",
      }),
    ).toEqual({
      error: "Too many authentication attempts. Try again in 2 minutes.",
    });
  });

  it("reports an error that carries no status", async () => {
    answer(500, { error: "Something broke" });
    expect(await signIn()).toEqual({
      status: "error",
      error: "Something broke",
    });
  });

  it("never sends a request to another path than the one written", async () => {
    answer(200, {});
    expect(await getLoginRequest("..")).toBe("unavailable");
    expect(fetch).not.toHaveBeenCalled();
  });

  it("bounds every request and refuses redirects", async () => {
    answer(404, {});
    expect(await getLoginRequest("r1")).toBeNull();
    expect(fetch).toHaveBeenCalledWith(
      new URL("https://api.example/v1/oidc/auth-requests/r1"),
      expect.objectContaining({
        redirect: "error",
        signal: expect.any(AbortSignal),
      }),
    );
  });
});

describe("visitor address", () => {
  const basic = `Basic ${btoa("portal:test-secret")}`;
  const register = () =>
    registerAccount({
      full_name: "A",
      username: "a",
      email: "a",
      password: "p",
    });
  const sent = async (request: () => Promise<unknown>) => {
    answer(200, {});
    await request();
    return new Headers(vi.mocked(fetch).mock.calls[0][1]?.headers);
  };
  const comeFrom = (address: string) => {
    vi.stubEnv("VERCEL", "1");
    visitor.headers = new Headers({ "x-vercel-forwarded-for": address });
  };

  it.each([
    ["password", signIn],
    ["second factor", () => submitSecondFactor("r1", "123456")],
    ["sign-in lookup", () => getLoginRequest("r1")],
  ])(
    "goes with the %s, which already carries credentials",
    async (_, request) => {
      comeFrom("2001:db8:1:2::9");
      const headers = await sent(request);
      expect(headers.get("X-Realm-Client-IP")).toBe("2001:db8:1:2::9");
      expect(headers.get("Authorization")).toBe(basic);
      expect(headers.has("X-Realm-Client-Auth")).toBe(false);
    },
  );

  it("goes with the credentials when creating an account", async () => {
    comeFrom("203.0.113.7");
    const headers = await sent(register);
    expect(headers.get("X-Realm-Client-IP")).toBe("203.0.113.7");
    expect(headers.get("X-Realm-Client-Auth")).toBe(basic);
  });

  it("is left out when it is not known", async () => {
    for (const request of [signIn, register]) {
      const headers = await sent(request);
      expect(headers.has("X-Realm-Client-IP")).toBe(false);
      expect(headers.has("X-Realm-Client-Auth")).toBe(false);
    }
    comeFrom("203.0.113.7, 203.0.113.8");
    expect((await sent(signIn)).has("X-Realm-Client-IP")).toBe(false);
  });
});

describe("loginErrorMessage", () => {
  it("answers unknown codes with a sentence", () => {
    for (const code of ["nope", "constructor", "__proto__"])
      expect(loginErrorMessage(code)).toBe("Sign-in failed. Try again.");
    expect(loginErrorMessage()).toBeUndefined();
  });
});
