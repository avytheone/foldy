import { Frame } from "@foldy/frame"
import type { Address, IndexAtom } from "@foldy/frame/adapter"
import pl, { type DataType } from "nodejs-polars"
import { numberTypes, unsupported, type Apply } from "./shared.ts"

const MAX_ROWS = 0xffff_ffff // The native Polars row index and slice length are UInt32.

async function countRows(frame: pl.LazyDataFrame): Promise<number> {
  return (await frame.select(pl.len()).collect()).item()
}

async function slice(frame: pl.LazyDataFrame, start: number, end: number | undefined) {
  if (end === undefined) return start < 0 ? frame.tail(Math.min(-start, MAX_ROWS)) : frame.slice(start, MAX_ROWS)
  if (start < 0 || end < 0) {
    if (start < 0 && end < 0 && start >= end) return frame.limit(0)
    // Polars' negative slice does not clip a start before the beginning like Array.slice does.
    const length = await countRows(frame)
    const clip = (bound: number) => bound < 0 ? Math.max(length + bound, 0) : Math.min(bound, length)
    start = clip(start)
    end = clip(end)
  }
  const length = Math.min(MAX_ROWS, Math.max(end - start, 0))
  return frame.slice(start, length)
}

async function takeAt(frame: pl.LazyDataFrame, positions: readonly number[]) {
  if (positions.length === 0) return frame.limit(0)
  let max = 0
  let fromEnd = false
  for (const position of positions) {
    if (position < 0) fromEnd = true
    else if (position > max) max = position
  }
  // For an all-positive request, neither the bounds check nor the gather needs the tail.
  const prefix = !fromEnd && max < MAX_ROWS ? frame.limit(max + 1) : frame
  const length = await countRows(prefix)
  let last = 0
  const indices = positions.map(position => {
    const index = position < 0 ? length + position : position
    if (index < 0 || index >= length) {
      throw new Frame.DataViolation({ rule: "position-out-of-bounds", message: `Frame.takeAt position ${position} is out of bounds` })
    }
    if (index > last) last = index
    return index
  })
  const input = fromEnd ? frame.limit(last + 1) : prefix
  return input.select(pl.all().gather(pl.Series("position", indices, pl.UInt32)))
}

async function loc(
  frame: pl.LazyDataFrame, fields: readonly string[], keys: ReadonlyArray<readonly IndexAtom[]>, names: ReadonlySet<string>,
) {
  if (keys.length === 0) return frame.limit(0)
  const schema: Readonly<Record<string, DataType>> =
    (await frame.select(fields.map(field => pl.col(field))).limit(0).collect()).schema
  const joinKeys: string[] = []
  const sourceKeys: pl.Expr[] = []
  const requests: pl.Series[] = []
  const requestCasts: pl.Expr[] = []
  for (let i = 0; i < fields.length; i++) {
    const field = fields[i]!
    const physical = schema[field]!
    const kind = physical.variant
    let alias = `__frame_loc_key_${i}`
    while (names.has(alias)) alias += "_"
    joinKeys.push(alias)
    let source = pl.col(field)
    const values = <A>(map: (atom: IndexAtom) => A) => keys.map(key => map(key[i]!))
    if (numberTypes[kind]) {
      // Widen the source, not the request: 0.1 does not match the Float32 value Math.fround(0.1).
      source = source.cast(pl.Float64)
      requests.push(pl.Series(alias, values(atom => typeof atom === "number" ? atom : null), pl.Float64))
    } else {
      switch (kind) {
        case "Int64":
        case "UInt64":
          // The JS binding cannot construct signed Int64 from bigint and can wrap out-of-range UInt64.
          // Parse only bigint labels on the native side; overflow becomes null, which never joins.
          requests.push(pl.Series(alias, values(atom => typeof atom === "bigint" ? String(atom) : null), pl.Utf8))
          requestCasts.push(pl.col(alias).cast(physical, false))
          break
        case "Categorical":
        case "Enum":
        case "Utf8":
        case "String":
          if (kind === "Categorical" || kind === "Enum") source = source.cast(pl.Utf8)
          requests.push(pl.Series(alias, values(atom => typeof atom === "string" && atom.isWellFormed() ? atom : null), pl.Utf8))
          break
        case "Bool":
          requests.push(pl.Series(alias, values(atom => typeof atom === "boolean" ? atom : null), pl.Bool))
          break
        case "Null":
          source = source.cast(pl.Float64)
          requests.push(pl.Series(alias, values(() => null), pl.Float64))
          break
        default:
          unsupported(`Frame.indexBy(...).loc on physical ${kind} column ${JSON.stringify(field)}`)
      }
    }
    sourceKeys.push(source.alias(alias))
  }
  let labels = pl.DataFrame(requests).lazy()
  if (requestCasts.length > 0) labels = labels.withColumns(...requestCasts)
  const options = { on: joinKeys, coalesce: true, nullsEqual: false, allowParallel: false }
  // Check the entire request before letting later projection or limit optimize the payload query.
  // The probe only sees key columns, and only the presence of an unmatched key crosses the JS boundary.
  const missing = await labels.join(frame.select(sourceKeys), { ...options, how: "anti" }).limit(1).collect()
  if (missing.height > 0) {
    throw new Frame.DataViolation({ rule: "missing-index-key", message: "Frame.indexBy(...).loc label does not exist" })
  }
  return labels.join(frame.withColumns(...sourceKeys), { ...options, how: "inner", maintainOrder: "left_right" })
    .select([...names])
}

export function applyAddress(address: Address, names: ReadonlySet<string>): Apply {
  switch (address._tag) {
    case "Slice": return frame => slice(frame, address.start, address.end)
    case "TakeAt": return frame => takeAt(frame, address.positions)
    case "Loc": return frame => loc(frame, address.fields, address.keys, names)
  }
}
