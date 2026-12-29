import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  FLOW_COOKIE,
  SESSION_COOKIE,
  type Session,
  seal,
  unseal,
} from "@/lib/session";
import { GET } from "./route";

const mocks = vi.hoisted(() => ({ grant: vi.fn(), session: vi.fn() }));
vi.mock("server-only", () => ({}));
vi.mock("openid-client", () => ({ authorizationCodeGrant: mocks.grant }));
vi.mock("@/lib/oidc", () => ({
  oidcConfig: async () => ({}),
  redirectUri: () => "https://accounts.example/auth/callback",
  sessionFromTokens: mocks.session,
}));

const session = (sub: string): Session => ({
  sub,
  accessToken: `token-${sub}`,
  accessTokenExpiresAt: 0,
  idToken: "",
});
const flow = {
  codeVerifier: "v",
  state: "s",
  nonce: "n",
  returnTo: "/account#delete",
  previousSub: "first",
};

async function comeBack(withFlow = true) {
  const cookies = [`${SESSION_COOKIE}=${await seal(session("first"), 60)}`];
  if (withFlow) cookies.push(`${FLOW_COOKIE}=${await seal(flow, 60)}`);
  return GET(
    new NextRequest("https://accounts.example/auth/callback?code=c&state=s", {
      headers: { cookie: cookies.join("; ") },
    }),
  );
}

describe("sign-in callback", () => {
  beforeEach(() => vi.resetAllMocks());

  it.each([
    ["the same person", "first", "/account#delete"],
    ["somebody else", "second", "/account?switched=1"],
  ])(
    "replaces the old session when %s signs in",
    async (_, sub, destination) => {
      mocks.session.mockResolvedValue(session(sub));
      const response = await comeBack();
      expect(response.headers.get("location")).toBe(
        `https://accounts.example${destination}`,
      );
      expect(
        await unseal<Session>(response.cookies.get(SESSION_COOKIE)?.value),
      ).toEqual(session(sub));
      expect(response.cookies.get(FLOW_COOKIE)?.value).toBe("");
      expect(mocks.grant.mock.calls[0][2]).toMatchObject({
        pkceCodeVerifier: "v",
        expectedState: "s",
        expectedNonce: "n",
      });
    },
  );

  it("stops at a page when the sign-in fails", async () => {
    mocks.grant.mockRejectedValue(new Error("refused"));
    const response = await comeBack();
    expect(response.headers.get("location")).toBe(
      "https://accounts.example/signed-out?error=sign-in-failed",
    );
    expect(response.cookies.has(SESSION_COOKIE)).toBe(false);
  });

  it("starts an ordinary sign-in when the flow is gone", async () => {
    const response = await comeBack(false);
    expect(response.headers.get("location")).toBe(
      "https://accounts.example/auth/sign-in",
    );
  });
});
