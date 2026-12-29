import { afterEach, describe, expect, it, vi } from "vitest";
import {
  getLoginRequest,
  loginErrorMessage,
  submitPassword,
} from "./realm-api";

vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({ headers: async () => new Headers() }));

const answer = (status: number, body: unknown, headers = {}) =>
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => new Response(JSON.stringify(body), { status, headers })),
  );
const signIn = () => submitPassword("r1", "someone", "password");

afterEach(() => vi.unstubAllGlobals());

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

describe("loginErrorMessage", () => {
  it("answers unknown codes with a sentence", () => {
    for (const code of ["nope", "constructor", "__proto__"])
      expect(loginErrorMessage(code)).toBe("Sign-in failed. Try again.");
    expect(loginErrorMessage()).toBeUndefined();
  });
});
