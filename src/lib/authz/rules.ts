import type { MongoQuery, RawRuleOf } from "@casl/ability";
import { createMongoAbility, type MongoAbility } from "@casl/ability";

// Mirrors realm-api's internal/authz: rules are CASL raw rules, realm-api enforces them,
// and the portal builds the same ability only to decide what to show. Validation here
// must reject exactly what the Go side rejects; the shared conformance fixtures and
// ability.test.ts keep the two in step.

export type AppAbility = MongoAbility;
export type Rule = RawRuleOf<AppAbility>;

const SUPPORTED_OPERATORS = [
  "$eq",
  "$ne",
  "$in",
  "$nin",
  "$all",
  "$gt",
  "$gte",
  "$lt",
  "$lte",
  "$exists",
  "$size",
  "$elemMatch",
] as const;

const supported = new Set<string>(SUPPORTED_OPERATORS);

export class InvalidRuleError extends Error {}

const isPlainObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

const isScalar = (v: unknown) =>
  v === null || ["string", "number", "boolean"].includes(typeof v);

const hasOperator = (obj: Record<string, unknown>) =>
  Object.keys(obj).some((k) => k.startsWith("$"));

function checkScalar(field: string, op: string, value: unknown) {
  if (!isScalar(value)) {
    throw new InvalidRuleError(
      `${op} on "${field}" expects a string, number, boolean or null`,
    );
  }
}

function checkOperator(field: string, op: string, value: unknown) {
  switch (op) {
    case "$eq":
    case "$ne":
      checkScalar(field, op, value);
      return;
    case "$in":
    case "$nin":
    case "$all":
      if (!Array.isArray(value))
        throw new InvalidRuleError(`${op} on "${field}" expects an array`);
      for (const item of value) checkScalar(field, op, item);
      return;
    case "$gt":
    case "$gte":
    case "$lt":
    case "$lte":
      if (typeof value !== "string" && typeof value !== "number") {
        throw new InvalidRuleError(
          `${op} on "${field}" expects a string or number`,
        );
      }
      return;
    case "$exists":
      if (typeof value !== "boolean")
        throw new InvalidRuleError(`$exists on "${field}" expects a boolean`);
      return;
    case "$size":
      if (typeof value !== "number")
        throw new InvalidRuleError(`$size on "${field}" expects a number`);
      return;
    case "$elemMatch":
      if (!isPlainObject(value) || Object.keys(value).length === 0) {
        throw new InvalidRuleError(
          `$elemMatch on "${field}" expects a non-empty object`,
        );
      }
      if (hasOperator(value)) checkField(field, value);
      else checkConditions(value);
      return;
    default:
      throw new InvalidRuleError(
        `field "${field}" uses unsupported operator "${op}"`,
      );
  }
}

function checkField(field: string, value: unknown) {
  if (!isPlainObject(value)) {
    checkScalar(field, "$eq", value);
    return;
  }
  if (Object.keys(value).length === 0 || !hasOperator(value)) {
    throw new InvalidRuleError(
      `field "${field}" compares against an object; use operators instead`,
    );
  }
  for (const [op, operand] of Object.entries(value)) {
    if (!supported.has(op))
      throw new InvalidRuleError(
        `field "${field}" uses unsupported operator "${op}"`,
      );
    checkOperator(field, op, operand);
  }
}

function checkConditions(conditions: Record<string, unknown>) {
  for (const [field, value] of Object.entries(conditions)) {
    if (field.startsWith("$"))
      throw new InvalidRuleError(
        `operator "${field}" is not allowed at document level`,
      );
    checkField(field, value);
  }
}

const asList = (v: unknown) =>
  v === undefined ? undefined : Array.isArray(v) ? v : [v];

/** Throws InvalidRuleError when realm-api would refuse the rule. */
function validateRule(rule: Rule): void {
  if (!isPlainObject(rule))
    throw new InvalidRuleError("rule must be an object");
  const actions = asList(rule.action);
  if (!actions || actions.length === 0)
    throw new InvalidRuleError("action is required");
  if (actions.some((a) => typeof a !== "string" || a === ""))
    throw new InvalidRuleError("action must not be empty");
  const subjects = asList(rule.subject);
  if (subjects?.some((s) => typeof s !== "string" || s === ""))
    throw new InvalidRuleError("subject must not be empty");
  const fields = asList(rule.fields);
  if (fields && fields.length === 0)
    throw new InvalidRuleError("fields cannot be an empty array");
  if (rule.conditions !== undefined) {
    if (!isPlainObject(rule.conditions))
      throw new InvalidRuleError("conditions must be an object");
    checkConditions(rule.conditions as MongoQuery as Record<string, unknown>);
  }
}

/** Builds the UI ability from rules realm-api compiled; any invalid rule fails the whole set. */
export function buildAbility(rules: Rule[]): AppAbility {
  rules.forEach((rule, i) => {
    try {
      validateRule(rule);
    } catch (error) {
      if (error instanceof InvalidRuleError)
        throw new InvalidRuleError(`rule ${i}: ${error.message}`);
      throw error;
    }
  });
  return createMongoAbility(rules);
}
