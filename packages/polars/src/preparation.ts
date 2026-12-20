import { Frame } from "@foldy/frame"
import { type ScalarNode, validateTime } from "@foldy/frame/adapter"
import pl from "nodejs-polars"
import { type Checks, type Scalar, type Shape, unsupported } from "./shared.ts"

// ECMAScript WhiteSpace + LineTerminator. Native strip() includes U+0085
// and misses U+FEFF, so supply the exact character set.
const spaces = "\t\n\v\f\r \u00a0\u1680\u2000\u2001\u2002\u2003\u2004\u2005\u2006\u2007\u2008\u2009\u200a\u2028\u2029\u202f\u205f\u3000\ufeff"

export function transformValue(operator: "trim" | "upper" | "lower" | "abs", value: Scalar): Scalar {
  return {
    ...value,
    make: types => {
      const x = value.make(types)
      switch (operator) {
        case "abs": return x.abs()
        case "trim": return x.str.stripChars(spaces)
        case "upper": return x.str.toUpperCase()
        case "lower": return x.str.toLowerCase()
      }
    },
  }
}

export function prepareTime(
  node: Extract<ScalarNode, { _tag: "Time" }>, value: Scalar, input: Shape, checks: Checks, phase: "row" | "group",
): Scalar {
  const format = validateTime(node)
  if (format.operator !== "localDate") {
    // The driver exposes non-strict strptime. Never substitute a null for a requested failure.
    if (format.onInvalid !== "null") unsupported("expr." + format.operator + " with onInvalid fail")
    const date = format.operator === "parseDate"
    return {
      row: value.row, kind: date ? "string" : "number",
      make: types => {
        const text = value.make(types)
        const valid = text.str.contains(format.pattern.source).and(text.str.startsWith("0000").not())
        const missing = pl.lit(null).cast(pl.String)
        const candidate = pl.when(valid).then(text).otherwise(missing)
        // Non-exact strptime may accept a shorter suffix (1900-02-29 becomes 0000-02-29).
        // Check the original civil day before the offset can change it.
        const day = date ? candidate : candidate.str.slice(0, 10)
        const parsed = day.str.strptime(pl.Date, "%Y-%m-%d").dt.strftime("%Y-%m-%d")
        const checked = pl.when(day.eq(parsed)).then(candidate).otherwise(missing)
        return date ? checked : checked.str.strptime(pl.Datetime("ms"), "%+").dt.timestamp().cast(pl.Float64)
      },
    }
  }
  if (phase === "group") unsupported("expr.localDate on a summary. Apply it in a subsequent row projection.")
  if (input.windowOperand) unsupported("expr.localDate inside a window operand. Project the value first.")
  const zone = format.formatter.resolvedOptions().timeZone
  const local = (ms: pl.Expr) => {
    // Polars can evaluate both branches of a conditional. Guard the conversion itself,
    // even outside the rows where the data check applies. Chrono's range is narrower
    // than JS Date's. Allow a day on either side of years 0001..9999 for the offset.
    const invalid = ms.isFinite().not().or(ms.floor().eq(ms).not()).or(ms.abs().gt(8_640_000_000_000_000))
    const unsafe = invalid.or(ms.lt(-62_135_596_800_000 - 86_400_000)).or(ms.gtEq(253_402_300_800_000 + 86_400_000))
    const safe = pl.when(unsafe).then(pl.lit(null)).otherwise(ms)
    return { invalid, unsafe, date: safe.cast(pl.Datetime("ms")).dt.convertTimeZone(zone) }
  }
  checks.push(async (frame, types) => {
    const relevant = input.active ? frame.filter(input.active(types)) : frame
    const { invalid, unsafe, date } = local(value.make(types))
    const year = date.dt.year()
    const bad = await relevant.filter(unsafe.or(year.lt(1)).or(year.gt(9999))).limit(1)
      .select([pl.len().alias("count"), invalid.cast(pl.UInt32).first().alias("malformed")]).collect()
    if (bad.item(0, "count") !== 0) {
      if (bad.item(0, "malformed")) {
        throw new Frame.DataViolation({ rule: "invalid-instant", message: "Expected integer Unix milliseconds in range" })
      }
      throw new Frame.DataViolation({ rule: "local-date-range", message: "Local year must be between 0001 and 9999" })
    }
  })
  return { row: value.row, kind: "string", make: types => local(value.make(types)).date.dt.strftime("%Y-%m-%d") }
}
