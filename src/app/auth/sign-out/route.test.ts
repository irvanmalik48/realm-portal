import { beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "./route";

const store = vi.hoisted(() => ({ get: vi.fn(), set: vi.fn() }));
vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({ cookies: async () => store }));

const signOut = (headers: Record<string, string>) =>
  POST(
    new Request("https://accounts.example/auth/sign-out", {
      method: "POST",
      headers,
    }),
  );

describe("sign-out", () => {
  beforeEach(() => vi.clearAllMocks());

  it("clears the session cookie with the attributes its prefix requires", async () => {
    const response = await signOut({ origin: "https://accounts.example" });
    expect(response.status).toBe(303);
    expect(store.set).toHaveBeenCalledWith(
      "__Host-realm_portal_session",
      "",
      expect.objectContaining({ maxAge: 0, path: "/", secure: true }),
    );
  });

  it.each([{ origin: "https://other.example" }, { origin: "null" }, {}])(
    "leaves the session alone for %j",
    async (headers) => {
      const response = await signOut(headers as Record<string, string>);
      expect(response.status).toBe(403);
      expect(store.set).not.toHaveBeenCalled();
    },
  );
});
