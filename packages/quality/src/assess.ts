import type { Profile } from "./profile.ts"

export interface ColumnRules {
  readonly required?: boolean
  readonly unique?: boolean
  readonly maxMissingRate?: number
}

export interface Rules<K extends string = string> {
  readonly minRows?: number
  readonly columns?: Readonly<Partial<Record<K, ColumnRules>>>
}

export type Check<K extends string = string> = { readonly expected: number } & (
  | ({ readonly status: "pass" | "fail"; readonly actual: number } & (
    | { readonly rule: "minRows"; readonly column?: never }
    | { readonly rule: "required" | "unique" | "maxMissingRate"; readonly column: K }
  ))
  | { readonly status: "no-data"; readonly rule: "maxMissingRate"; readonly column: K; readonly actual: null }
)

export interface Report<K extends string = string> {
  readonly passed: boolean
  readonly checks: ReadonlyArray<Check<K>>
  readonly violations: ReadonlyArray<Check<K> & { readonly status: "fail" }>
}

function validate(rules: ColumnRules): void {
  if (!rules || typeof rules !== "object" || Array.isArray(rules)) throw new TypeError("Expected column rules")
  for (const name of Object.keys(rules)) {
    if (name !== "required" && name !== "unique" && name !== "maxMissingRate") throw new TypeError("Unknown rule " + name)
  }
  const { required, unique, maxMissingRate } = rules
  if ((required !== undefined && typeof required !== "boolean") || (unique !== undefined && typeof unique !== "boolean")) {
    throw new TypeError("required and unique must be booleans")
  }
  if (maxMissingRate !== undefined && (!Number.isFinite(maxMissingRate) || maxMissingRate < 0 || maxMissingRate > 1)) {
    throw new RangeError("maxMissingRate must be a fraction in [0, 1]")
  }
}

function checkColumns<K extends string>(checks: Check<K>[], profile: Profile<K>, columns: NonNullable<Rules<K>["columns"]>) {
  if (!columns || typeof columns !== "object" || Array.isArray(columns)) throw new TypeError("Expected a map of column rules")
  for (const column of Object.keys(columns).sort() as K[]) {
    if (!Object.hasOwn(profile.columns, column)) throw new TypeError("Unmeasured column " + JSON.stringify(column))
    const rule = columns[column]!
    validate(rule)
    const { missing, duplicates, missingRate } = profile.columns[column]
    if (rule.required) {
      checks.push({ rule: "required", column, status: missing === 0 ? "pass" : "fail", actual: missing, expected: 0 })
    }
    if (rule.unique) {
      checks.push({ rule: "unique", column, status: duplicates === 0 ? "pass" : "fail", actual: duplicates, expected: 0 })
    }
    const expected = rule.maxMissingRate
    if (expected !== undefined) {
      checks.push(missingRate === null
        ? { rule: "maxMissingRate", column, status: "no-data", actual: null, expected }
        : { rule: "maxMissingRate", column, status: missingRate <= expected ? "pass" : "fail", actual: missingRate, expected })
    }
  }
}

/** Evaluate all configured rules, first on the table and then in ascending column-name order. */
export function assess<K extends string, const C extends string = never>(
  profile: Profile<K>,
  rules: Rules<NoInfer<K>> & Rules<C> & ([C] extends [NoInfer<K>] ? unknown : never),
): Report<K> {
  if (!rules || typeof rules !== "object" || Array.isArray(rules)) throw new TypeError("Expected quality rules")
  for (const name of Object.keys(rules)) {
    if (name !== "minRows" && name !== "columns") throw new TypeError("Unknown rule " + name)
  }
  const checks: Check<K>[] = []
  const { minRows, columns } = rules
  if (minRows !== undefined) {
    if (!Number.isSafeInteger(minRows) || minRows < 0) throw new RangeError("minRows must be a non-negative safe integer")
    checks.push({
      rule: "minRows", status: profile.rows >= minRows ? "pass" : "fail", actual: profile.rows, expected: minRows,
    })
  }
  if (columns !== undefined) checkColumns(checks, profile, columns)
  const violations = checks.filter((check): check is Check<K> & { status: "fail" } => check.status === "fail")
  return { passed: violations.length === 0, checks, violations }
}
