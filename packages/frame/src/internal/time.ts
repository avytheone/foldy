import { DataViolation, InvalidPlan } from "../errors.ts"
import type { ScalarNode } from "./expression.ts"

type TimeNode = Extract<ScalarNode, { _tag: "Time" }>

// The same anchored grammar runs in JavaScript and in native string filters.
// Validate day-of-month separately. Never let a date parser guess a format.
const date = "([0-9]{4})-([0-9]{2})-([0-9]{2})"
const hour = "(?:[01][0-9]|2[0-3])"
const minute = "[0-5][0-9]"
const instant = date + "T(" + hour + "):(" + minute + "):(" + minute + ")(?:[.]([0-9]{1,3}))?(Z|[+-]" + hour + ":" + minute + ")"

/** Validate the static options once per expression, before opening a source. */
export function validateTime(node: TimeNode) {
  if (node.operator !== "localDate") {
    if (node.onInvalid !== "fail" && node.onInvalid !== "null") {
      throw new InvalidPlan({ message: node.operator + ' requires onInvalid "fail" or "null"' })
    }
    const pattern = new RegExp("^" + (node.operator === "parseDate" ? date : instant) + "$")
    return { operator: node.operator, onInvalid: node.onInvalid, pattern } as const
  }
  const { timeZone } = node
  if (typeof timeZone !== "string" || !timeZone || /^[+-]/.test(timeZone)) {
    throw new InvalidPlan({ message: "localDate requires a named time zone" })
  }
  try {
    const formatter = new Intl.DateTimeFormat("en-US", {
      timeZone, calendar: "gregory", numberingSystem: "latn", era: "short", year: "numeric", month: "2-digit", day: "2-digit",
    })
    return { operator: node.operator, formatter } as const
  } catch {
    throw new InvalidPlan({ message: "Unknown time zone " + JSON.stringify(timeZone) })
  }
}

function parse(value: string, pattern: RegExp): string | number | null {
  const match = pattern.exec(value)
  if (!match) return null
  const year = Number(match[1]), month = Number(match[2]), day = Number(match[3])
  // Date.UTC interprets years 0–99 as 1900–1999. Set the full year explicitly.
  const midnight = new Date(0)
  midnight.setUTCFullYear(year, month - 1, day)
  if (year === 0 || midnight.getUTCFullYear() !== year || midnight.getUTCMonth() !== month - 1 || midnight.getUTCDate() !== day) {
    return null
  }
  const zone = match[8]
  if (zone === undefined) return value
  const offset = zone === "Z" ? 0
    : (zone[0] === "-" ? -1 : 1) * (Number(zone.slice(1, 3)) * 60 + Number(zone.slice(4)))
  const minutes = Number(match[4]) * 60 + Number(match[5]) - offset
  const millis = Number((match[7] ?? "").padEnd(3, "0"))
  return midnight.getTime() + (minutes * 60 + Number(match[6])) * 1000 + millis
}

function localDate(value: unknown, formatter: Intl.DateTimeFormat): string {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || Math.abs(value) > 8_640_000_000_000_000) {
    throw new DataViolation({ rule: "invalid-instant", message: "Expected integer Unix milliseconds in range" })
  }
  let year = "", month = "", day = "", era = ""
  for (const part of formatter.formatToParts(value)) {
    switch (part.type) {
      case "year": year = part.value; break
      case "month": month = part.value; break
      case "day": day = part.value; break
      case "era": era = part.value; break
    }
  }
  if (era !== "AD" || year.length > 4) {
    throw new DataViolation({ rule: "local-date-range", message: "Local year must be between 0001 and 9999" })
  }
  return year.padStart(4, "0") + "-" + month + "-" + day
}

export function compileTime(node: TimeNode): (value: unknown) => string | number | null {
  const format = validateTime(node)
  if (format.operator === "localDate") return value => value == null ? null : localDate(value, format.formatter)
  return value => {
    if (value == null) return null
    const parsed = typeof value === "string" ? parse(value, format.pattern) : null
    if (parsed === null && format.onInvalid === "fail") {
      if (format.operator === "parseDate") {
        throw new DataViolation({ rule: "invalid-date", message: "Expected a valid Gregorian date in YYYY-MM-DD form" })
      }
      throw new DataViolation({ rule: "invalid-instant", message: "Expected an ISO timestamp with seconds and Z or an explicit offset" })
    }
    return parsed
  }
}
