import { describe, expect, it } from "vitest";
import { nextStepUrl, parsePopupResult } from "./popup-sign-in";

const completion = "https://api.example/oidc/login/complete";
const next = (fragment: string) => {
  const result = parsePopupResult(fragment);
  return result && nextStepUrl(result, completion);
};

describe("popup sign-in", () => {
  it("redeems a ticket at realm-api", () => {
    expect(next("#authRequestID=r1&ticket=a%2Bb")).toBe(
      `${completion}?authRequestID=r1&ticket=a%2Bb`,
    );
  });

  it("returns to the sign-in page for a 2FA code or an error", () => {
    expect(next("#authRequestID=r1&step=2fa")).toBe("/login?authRequestID=r1");
    expect(next("#authRequestID=r1&error=email_conflict")).toBe(
      "/login?authRequestID=r1&error=email_conflict",
    );
  });

  it("never takes a destination from the fragment", () => {
    expect(next("#authRequestID=//evil.example&next=//evil.example")).toBe(
      "/login?authRequestID=%2F%2Fevil.example",
    );
    expect(next("#ticket=t")).toBeNull();
    expect(next("")).toBeNull();
  });
});
