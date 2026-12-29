import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Session } from "./session";

const visitor = vi.hoisted(() => ({ headers: new Headers() }));
vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({ headers: async () => visitor.headers }));

const session: Session = {
  sub: "u1",
  accessToken: "old",
  accessTokenExpiresAt: 0,
  refreshToken: "refresh",
  idToken: "",
};
const basic = `Basic ${btoa("portal:test-secret")}`;

/** Answers as realm-api would, and records the requests by path. */
function serve(tokenHost = "https://api.example") {
  const requests = new Map<string, { headers: Headers; init: RequestInit }>();
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: string | URL, init: RequestInit = {}) => {
      const { pathname } = new URL(input);
      requests.set(pathname, { headers: new Headers(init.headers), init });
      if (pathname === "/.well-known/openid-configuration")
        return Response.json({
          issuer: "https://api.example",
          token_endpoint: `${tokenHost}/oauth2/token`,
          userinfo_endpoint: "https://api.example/oauth2/userinfo",
        });
      if (pathname === "/oauth2/token")
        return Response.json({ access_token: "new", token_type: "Bearer" });
      return Response.json({ sub: "u1", name: "Someone" });
    }),
  );
  return requests;
}
const comeFrom = (address: string) => {
  visitor.headers = new Headers({ "x-vercel-forwarded-for": address });
};
/** The configuration is kept per module, so every test loads its own. */
const refresh = async () => (await import("./oidc")).refreshSession(session);

beforeEach(() => {
  vi.resetModules();
  vi.stubEnv("VERCEL", "1");
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  visitor.headers = new Headers();
});

describe("visitor address on token requests", () => {
  it("goes with the refresh and the profile, but not the shared discovery", async () => {
    const requests = serve();
    comeFrom("203.0.113.7");
    expect(await refresh()).toMatchObject({ accessToken: "new" });

    const discovery = requests.get("/.well-known/openid-configuration");
    expect(discovery?.headers.has("X-Realm-Client-IP")).toBe(false);
    expect(discovery?.headers.has("X-Realm-Client-Auth")).toBe(false);
    for (const [path, authorization] of [
      ["/oauth2/token", expect.stringMatching(/^Basic /)],
      ["/oauth2/userinfo", "Bearer new"],
    ]) {
      const request = requests.get(path);
      expect(request?.headers.get("X-Realm-Client-IP")).toBe("203.0.113.7");
      expect(request?.headers.get("X-Realm-Client-Auth")).toBe(basic);
      expect(request?.headers.get("Authorization")).toEqual(authorization);
      expect(request?.init).toMatchObject({
        cache: "no-store",
        redirect: "manual",
      });
    }
  });

  it("follows the visitor of each request", async () => {
    const requests = serve();
    const { refreshSession } = await import("./oidc");
    for (const address of ["203.0.113.7", "203.0.113.8"]) {
      comeFrom(address);
      await refreshSession(session);
      expect(
        requests.get("/oauth2/token")?.headers.get("X-Realm-Client-IP"),
      ).toBe(address);
    }
  });

  it("is left out when it is not known", async () => {
    const requests = serve();
    comeFrom("unknown");
    expect(await refresh()).toMatchObject({ accessToken: "new" });
    for (const { headers } of requests.values()) {
      expect(headers.has("X-Realm-Client-IP")).toBe(false);
      expect(headers.has("X-Realm-Client-Auth")).toBe(false);
    }
  });

  it("stays away from other hosts", async () => {
    const requests = serve("https://other.example");
    comeFrom("203.0.113.7");
    await refresh();
    const { headers } = requests.get("/oauth2/token") ?? {};
    expect(headers?.has("X-Realm-Client-IP")).toBe(false);
    expect(headers?.has("X-Realm-Client-Auth")).toBe(false);
  });
});
