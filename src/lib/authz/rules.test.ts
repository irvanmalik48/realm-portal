import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { subject } from "@casl/ability";
import { describe, expect, it } from "vitest";
import { buildAbility, InvalidRuleError, type Rule } from "./rules";

// The fixtures are copied from realm-api/internal/authz/testdata/conformance, which is
// the source of truth. The Go evaluator runs the same files, so a change to either side's
// semantics fails one of the two suites.

type Check = {
  action: string;
  subject: string;
  object?: Record<string, unknown>;
  field?: string;
  expected: boolean;
};
type Suite = {
  description: string;
  cases: { name: string; rules: Rule[]; checks: Check[] }[];
};

const dir = join(__dirname, "conformance");
const suites = readdirSync(dir)
  .filter((f) => f.endsWith(".json"))
  .map(
    (f) =>
      [f, JSON.parse(readFileSync(join(dir, f), "utf8")) as Suite] as const,
  );

describe("conformance with realm-api", () => {
  it("has fixtures", () => {
    expect(suites.length).toBeGreaterThan(0);
  });

  for (const [file, suite] of suites) {
    for (const c of suite.cases) {
      it(`${file}: ${c.name}`, () => {
        const ability = buildAbility(c.rules);
        for (const check of c.checks) {
          const target = check.object
            ? subject(check.subject, structuredClone(check.object))
            : check.subject;
          expect(
            ability.can(check.action, target, check.field),
            JSON.stringify(check),
          ).toBe(check.expected);
        }
      });
    }
  }
});

// Same list as TestNewAbilityRejectsInvalidRules in realm-api.
const invalid: Record<string, unknown> = {
  "missing action": { subject: "a" },
  "empty fields": { action: "read", subject: "a", fields: [] },
  "top-level operator": {
    action: "read",
    subject: "a",
    conditions: { $or: [{ a: 1 }] },
  },
  regex: {
    action: "read",
    subject: "a",
    conditions: { name: { $regex: "^a" } },
  },
  where: { action: "read", subject: "a", conditions: { x: { $where: "1" } } },
  "object equality": {
    action: "read",
    subject: "a",
    conditions: { author: { id: "u1" } },
  },
  "mixed operator and field": {
    action: "read",
    subject: "a",
    conditions: { x: { $eq: 1, y: 2 } },
  },
  "array equality": {
    action: "read",
    subject: "a",
    conditions: { tags: ["a"] },
  },
  "in without array": {
    action: "read",
    subject: "a",
    conditions: { x: { $in: "a" } },
  },
  "in with object item": {
    action: "read",
    subject: "a",
    conditions: { x: { $in: [{ a: 1 }] } },
  },
  "gt with bool": {
    action: "read",
    subject: "a",
    conditions: { x: { $gt: true } },
  },
  "exists with string": {
    action: "read",
    subject: "a",
    conditions: { x: { $exists: "yes" } },
  },
  "size with string": {
    action: "read",
    subject: "a",
    conditions: { x: { $size: "2" } },
  },
  "empty elemMatch": {
    action: "read",
    subject: "a",
    conditions: { x: { $elemMatch: {} } },
  },
  "elemMatch bad nested": {
    action: "read",
    subject: "a",
    conditions: { x: { $elemMatch: { $regex: "a" } } },
  },
  "a missing rule": null,
};

describe("validation matches realm-api", () => {
  for (const [name, rule] of Object.entries(invalid)) {
    it(`rejects ${name}`, () => {
      expect(() => buildAbility([rule as Rule])).toThrow(InvalidRuleError);
    });
  }

  it("accepts every operator realm-api supports", () => {
    expect(() =>
      buildAbility([
        {
          action: ["read", "update"],
          subject: "hq:Post",
          fields: ["title", "meta.*"],
          conditions: {
            authorId: "u1",
            status: { $ne: "archived", $in: ["draft", "live"] },
            tags: { $all: ["go"], $size: 2 },
            level: { $gte: 1, $lt: 5 },
            deletedAt: { $exists: false },
            reviewers: { $elemMatch: { id: "u2", role: { $nin: ["viewer"] } } },
          },
        },
      ]),
    ).not.toThrow();
  });
});
