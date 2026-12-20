import { Frame } from "@foldy/frame"
import type { Plan } from "@foldy/frame/adapter"
import pl from "nodejs-polars"
import { unsupported } from "./shared.ts"

// nodejs-polars converts signed Int64 to JS number (lossy above 2^53). Never return it from concat/distinct.
const primitiveType = /^DataType\((?:Null|Bool|String|Float(?:32|64)|U?Int(?:8|16|32)|UInt64)\)$/
const numberType = /^DataType\((?:Float(?:32|64)|U?Int(?:8|16|32))\)$/

export async function concatFrames(frames: pl.LazyDataFrame[], names: string[]): Promise<pl.LazyDataFrame> {
  if (frames.length === 1) return frames[0]!
  // nodejs-polars enables supertype coercion even for lazy "vertical" concat.
  // Resolve schemas before a downstream projection/limit can hide incompatible columns.
  const schemas = await Promise.all(frames.map(async frame => (await frame.limit(0).collect()).schema))
  const projections: pl.Expr[][] = frames.map(() => [])
  for (const name of names) {
    const types = schemas.map(schema => schema[name]!)
    const kinds = types.map(String)
    if (kinds.some(kind => !primitiveType.test(kind))) unsupported("frame.concat on unsupported physical columns")
    const known = kinds.filter(kind => kind !== "DataType(Null)")
    let target = types[kinds.findIndex(kind => kind !== "DataType(Null)")] ?? types[0]!
    if (known.some(kind => kind !== String(target))) {
      // All these values are exactly representable as JS numbers / Float64.
      // In particular, never coerce Int64/UInt64 to Float64 or numbers to strings.
      if (!known.every(kind => numberType.test(kind))) {
        unsupported(`frame.concat column ${JSON.stringify(name)} with different physical types`)
      }
      target = pl.Float64
    }
    for (let i = 0; i < frames.length; i++) {
      const value = pl.col(name)
      projections[i]!.push(kinds[i] === String(target) ? value : value.cast(target))
    }
  }
  return pl.concat(frames.map((frame, i) => frame.select(projections[i]!)), {
    how: "vertical", parallel: false, rechunk: false,
  })
}

export async function distinctFrame(frame: pl.LazyDataFrame, names: string[]): Promise<pl.LazyDataFrame> {
  // Project first: Frame.distinct(fields) returns ONLY the selected fields.
  const selected = frame.select(names)
  const schema = (await selected.limit(0).collect()).schema
  if (names.some(name => !primitiveType.test(String(schema[name])))) unsupported("frame.distinct on unsupported physical columns")
  // Nulls (and NaNs) compare equal; first also preserves the representative's signed zero.
  return selected.unique(names, "first", true)
}

export async function dropDuplicatesFrame(
  frame: pl.LazyDataFrame, keys: string[], keep: "first" | "last" | "none",
): Promise<pl.LazyDataFrame> {
  const schema = (await frame.select(keys).limit(0).collect()).schema
  // Signed Int64 is safe inside Polars; only the final JS records boundary may reject it.
  if (keys.some(name => schema[name]?.variant !== "Int64" && !primitiveType.test(String(schema[name])))) {
    unsupported("frame.dropDuplicates on unsupported physical key columns")
  }
  return frame.unique(keys, keep, true)
}

type JoinOptions = Extract<Plan<never, never>, { _tag: "Join" }>["options"]

export async function joinFrames(
  left: pl.LazyDataFrame, right: pl.LazyDataFrame, leftNames: ReadonlySet<string>, rightNames: ReadonlySet<string>,
  { on: keys, how, cardinality }: JoinOptions,
): Promise<pl.LazyDataFrame> {
  const filter = how === "semi" || how === "anti"
  if (filter) right = right.select([...keys])
  // Resolve both physical schemas before a downstream projection or limit can hide an unsafe column.
  const [leftSchema, rightSchema] = await Promise.all([
    left.limit(0).collect().then(data => data.schema), right.limit(0).collect().then(data => data.schema),
  ])
  for (const [names, schema] of [[leftNames, leftSchema], [rightNames, rightSchema]] as const) {
    for (const name of filter ? keys : names) {
      if (!primitiveType.test(String(schema[name]))) unsupported("frame.join on unsupported physical columns")
    }
  }
  const leftKeys = [...keys]
  for (const [i, name] of keys.entries()) {
    const leftType = leftSchema[name]!, rightType = rightSchema[name]!
    const a = String(leftType), b = String(rightType)
    if (a === b) continue
    if (b === "DataType(Null)") {
      right = right.withColumns(pl.col(name).cast(leftType).alias(name))
      continue
    }
    // JS number keys compare by value regardless of their Polars physical width.
    // In a filtering join cast a private key, preserving the original left column on disk.
    const target = a === "DataType(Null)" ? rightType : numberType.test(a) && numberType.test(b)
      ? pl.Float64 : unsupported(`frame.join key ${JSON.stringify(name)} with different physical types`)
    let alias = name
    if (filter) {
      alias = "__frame_join_key"
      while (leftNames.has(alias) || leftKeys.includes(alias)) alias += "_"
      leftKeys[i] = alias
    }
    left = left.withColumns(pl.col(name).cast(target).alias(alias))
    if (a !== "DataType(Null)") right = right.withColumns(pl.col(name).cast(target).alias(name))
  }
  // Null keys are neither matches nor duplicates. Validate BEFORE the join, regardless of later limit/preview/write.
  const complete = (frame: pl.LazyDataFrame) => frame.filter(keys.map(name => pl.col(name).isNotNull()).reduce((a, b) => a.and(b)))
  let alias = "__frame_join_duplicate_count"
  while (keys.includes(alias)) alias += "_"
  const duplicate = async (frame: pl.LazyDataFrame) => {
    return (await complete(frame).groupBy([...keys], false).agg(pl.len().alias(alias))
      .filter(pl.col(alias).gt(1)).limit(1).collect()).height > 0
  }
  const rightUnique = cardinality === "one-to-one" || cardinality === "many-to-one"
  const leftUnique = cardinality === "one-to-one" || cardinality === "one-to-many"
  if (rightUnique && await duplicate(right)) {
    throw new Frame.DataViolation({ rule: "duplicate-join-key", message: `Frame.join ${cardinality} requires unique keys on the right input` })
  }
  if (leftUnique && await duplicate(left)) {
    throw new Frame.DataViolation({ rule: "duplicate-join-key", message: `Frame.join ${cardinality} requires unique keys on the left input` })
  }
  if (filter) {
    return left.join(right, {
      leftOn: leftKeys, rightOn: [...keys], how, nullsEqual: false, maintainOrder: "left", allowParallel: false,
    }).select([...leftNames])
  }
  const result = left.join(right, {
    on: [...keys], how, coalesce: true, nullsEqual: false, maintainOrder: "left_right", allowParallel: false,
  })
  return result.select([...leftNames, ...[...rightNames].filter(name => !leftNames.has(name))])
}
