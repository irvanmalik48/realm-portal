import { describe, expect, it, vi } from "vitest";
import { FLOW_COOKIE, type LoginFlow, unseal } from "@/lib/session";
import { signInAgainUrl } from "@/lib/sign-in-again";
import { GET } from "./route";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/oidc", async () => {
  const client = await import("openid-client");
  const config = new client.Configuration(
    {
      issuer: "https://api.example",
      authorization_endpoint: "https://api.example/oauth2/authorize",
    },
    "portal",
  );
  return {
    oidcConfig: async () => config,
    redirectUri: () => "https://accounts.example/auth/callback",
  };
});

async function start(path: string) {
  const response = await GET(new Request(`https://accounts.example${path}`));
  const to = new URL(response.headers.get("location") ?? "");
  const flow = await unseal<LoginFlow>(
    response.cookies.get(FLOW_COOKIE)?.value,
  );
  return { to, flow };
}

describe("sign-in", () => {
  it("continues an existing sign-in by default", async () => {
    const { to, flow } = await start("/auth/sign-in?returnTo=/admin/roles");
    expect(to.searchParams.has("prompt")).toBe(false);
    expect(flow?.returnTo).toBe("/admin/roles");
  });

  it("asks for a new sign-in with the usual checks in place", async () => {
    const { to, flow } = await start(signInAgainUrl("password"));
    const sent = Object.fromEntries(to.searchParams);
    expect(to.origin + to.pathname).toBe(
      "https://api.example/oauth2/authorize",
    );
    expect(sent).toMatchObject({
      prompt: "login",
      code_challenge_method: "S256",
      code_challenge: expect.any(String),
      state: flow?.state,
      nonce: flow?.nonce,
    });
    // Nothing about the interrupted change is kept
    expect(Object.keys(flow ?? {}).sort()).toEqual([
      "codeVerifier",
      "nonce",
      "returnTo",
      "state",
    ]);
    expect(flow?.returnTo).toBe("/account#password");
  });

  it.each([
    "/auth/sign-in?again=other&returnTo=/admin",
    "/auth/sign-in?again=//other.example",
    "/auth/sign-in?again=&returnTo=https://other.example",
  ])("comes back to the account page for %s", async (path) => {
    const { to, flow } = await start(path);
    expect(to.searchParams.get("prompt")).toBe("login");
    expect(flow?.returnTo).toBe("/account");
  });
});
