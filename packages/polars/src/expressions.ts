import { Frame } from "@foldy/frame"
import { expressionNode, Float64Moments, floatUnits, fromUnits, validateMembership, validateMoment, type MomentSpec, type ScalarNode } from "@foldy/frame/adapter"
import pl, { type DataType } from "nodejs-polars"
import { prepareTime, transformValue } from "./preparation.ts"
import { canBeNaN, checkPhysicalTypes, invalid, numberTypes, unsupported, validateName, type Checks, type PhysicalType, type PhysicalTypes, type Scalar, type Shape } from "./shared.ts"

const comparison = { eq: "eq", gt: "gt", gte: "gtEq", lt: "lt", lte: "ltEq" } as const

export function nodeOf(expression: { readonly [expressionNode]: ScalarNode }): ScalarNode {
  return expression?.[expressionNode] ?? invalid("Expected a Frame expression")
}

function column(node: Extract<ScalarNode, { _tag: "Field" }>, input: Shape): Scalar {
  const path: string[] = []
  let field = node
  while (true) {
    if (field.scope !== input.scope) invalid(`Field ${JSON.stringify(field.key)} belongs to a different frame`)
    if (field.parent === undefined) break
    validateName(field.key, "struct")
    path.push(field.key)
    field = field.parent
  }
  if (!input.names.has(field.key)) invalid(`Unknown column ${JSON.stringify(field.key)}`)
  const root = input.bindings?.get(field.key) ?? field.key
  return { row: true, make: () => path.reduceRight((expr, key) => expr.struct.field(key), pl.col(root)) }
}

function nullPredicate(): pl.Expr {
  return pl.lit(null).cast(pl.Bool)
}

const wideTypes = { Int64: pl.Int64, UInt64: pl.UInt64 } as const
type WideType = keyof typeof wideTypes
type ScalarKind = NonNullable<Scalar["kind"]> | "bigint"

function isWideType(type: PhysicalType | undefined): type is WideType {
  return type === "Int64" || type === "UInt64"
}

function fitsWide(value: bigint, type: WideType): boolean {
  return type === "Int64" ? value >= -9223372036854775808n && value <= 9223372036854775807n
    : value >= 0n && value <= 18446744073709551615n
}

function physicalKind(type: PhysicalType | undefined): ScalarKind | undefined {
  if (isWideType(type)) return "bigint"
  if (type !== undefined && numberTypes[type]) return "number"
  switch (type) {
    case "String": case "Utf8": case "Categorical": case "Enum": return "string"
    case "Bool": return "boolean"
    case "Null": return "null"
    default: return undefined
  }
}

function operand(value: Scalar, expected: "string" | "number", operator: string, checks: Checks): Scalar {
  checkPhysicalTypes(checks, [value])
  const check = (kind: ScalarKind | undefined) => {
    if (kind !== expected && kind !== "null") unsupported(`${operator} requires ${expected} input`)
  }
  if (value.kind !== undefined) check(value.kind)
  return {
    row: value.row, kind: expected,
    make: types => {
      if (value.kind === undefined) check(physicalKind(types.get(value.make)))
      return value.make(types).cast(expected === "number" ? pl.Float64 : pl.String)
    },
  }
}

function inCandidates<A>(expr: pl.Expr, values: A[], series: (items: A[]) => pl.Series): pl.Expr {
  if (values.length !== 0) return expr.isIn(pl.lit(series(values)))
  // In a Parquet filter Polars can simplify NOT IN [] to true even for a null input.
  return pl.when(expr.isNull()).then(nullPredicate()).otherwise(pl.lit(false))
}

function isIn(node: Extract<ScalarNode, { _tag: "IsIn" }>, input: Shape, checks: Checks, phase: "row" | "group"): Scalar {
  validateMembership(node.values)
  if (node.value._tag === "Literal") {
    const { value } = node.value
    const result = value == null ? null : node.values.includes(value)
    return { make: () => pl.lit(result).cast(pl.Bool), row: false, kind: "boolean" }
  }
  const value = scalar(node.value, input, checks, phase)
  checkPhysicalTypes(checks, [value])
  return {
    make: types => {
      const expr = value.make(types)
      const physical = types.get(value.make)
      const kind = value.kind ?? physicalKind(physical)
      if (kind === "null") return expr.cast(pl.Bool)
      if (kind === "number") {
        // Widen a Float32 column before comparing it to exact Float64 candidates.
        return inCandidates(expr.cast(pl.Float64), node.values.filter(value => typeof value === "number"),
          items => pl.Series("candidates", items, pl.Float64))
      }
      if (kind === "string") {
        return inCandidates(expr.cast(pl.String), node.values.filter(value => typeof value === "string" && value.isWellFormed()),
          items => pl.Series("candidates", items, pl.String))
      }
      if (kind === "boolean") {
        return inCandidates(expr, node.values.filter(value => typeof value === "boolean"), items => pl.Series("candidates", items, pl.Bool))
      }
      if (isWideType(physical)) {
        // Encode the list from decimal strings on the native side, never via JS numbers.
        const candidates: string[] = []
        for (const item of node.values) {
          if (typeof item === "bigint" && fitsWide(item, physical)) candidates.push(String(item))
        }
        return inCandidates(expr, candidates, items => pl.Series("candidates", items, pl.String).cast(wideTypes[physical]))
      }
      return unsupported(`isIn on physical ${physical} input`)
    },
    row: value.row, kind: "boolean",
  }
}

function bigintLiteral(value: bigint, type?: WideType): pl.Expr {
  const target = type ?? (fitsWide(value, "UInt64") ? "UInt64" : fitsWide(value, "Int64") ? "Int64"
    : unsupported("bigint literal outside Int64 and UInt64"))
  return pl.lit(String(value)).cast(wideTypes[target])
}

function branch(input: Shape, mask: (types: PhysicalTypes) => pl.Expr): Shape {
  const outer = input.active
  return { ...input, active: outer ? types => outer(types).and(mask(types)) : mask }
}

/** Polars evaluates both sides of a conditional. Only reject a domain
 * error where the local row expression would actually reach this call. */
function numericUnary(
  operator: "sqrt" | "exp" | "log", value: Scalar, input: Shape, checks: Checks,
): Scalar {
  checkPhysicalTypes(checks, [value])
  const make = (types: PhysicalTypes) => {
    const column = value.make(types).cast(pl.Float64)
    return operator === "sqrt" ? column.pow(0.5) : column[operator]()
  }
  checks.push(async (frame, types) => {
    const kind = value.kind ?? physicalKind(types.get(value.make))
    if (kind !== "number" && kind !== "null") unsupported(`${operator} on non-numeric input`)
    const column = value.make(types).cast(pl.Float64)
    let bad = column.isFinite().not()
    if (operator === "sqrt") bad = bad.or(column.lt(0))
    if (operator === "log") bad = bad.or(column.ltEq(0))
    const relevant = input.active ? frame.filter(input.active(types)) : frame
    if ((await relevant.filter(bad).limit(1).collect()).height > 0) {
      throw new Frame.DataViolation({ rule: "numeric-domain", message: `Input outside the domain of ${operator}` })
    }
    if (operator === "exp" && (await relevant.filter(make(types).isFinite().not()).limit(1).collect()).height > 0) {
      throw new Frame.DataViolation({ rule: "numeric-range", message: "Non-finite result of exp" })
    }
  })
  return { row: value.row, kind: "number", make }
}

function fillNull(
  leftNode: ScalarNode, rightNode: ScalarNode, input: Shape, checks: Checks, phase: "row" | "group",
): Scalar {
  const leftBig = leftNode._tag === "Literal" && typeof leftNode.value === "bigint" ? leftNode.value : undefined
  const rightBig = rightNode._tag === "Literal" && typeof rightNode.value === "bigint" ? rightNode.value : undefined
  const left: Scalar = leftBig === undefined ? scalar(leftNode, input, checks, phase)
    : { make: () => bigintLiteral(leftBig), row: false }
  const fallback = phase === "row" ? branch(input, types => left.make(types).isNull()) : input
  const right: Scalar = rightBig === undefined ? scalar(rightNode, fallback, checks, phase)
    : { make: () => bigintLiteral(rightBig), row: false }
  const leftKind = leftBig === undefined ? left.kind : "bigint"
  const rightKind = rightBig === undefined ? right.kind : "bigint"
  const incompatible = "fillNull between different scalar types"
  if (leftKind !== undefined && rightKind !== undefined && leftKind !== rightKind && leftKind !== "null" && rightKind !== "null") {
    unsupported(incompatible)
  }
  // Native fillNull can choose a lossy supertype. Resolve physical widths even for known number expressions.
  checkPhysicalTypes(checks, [{ make: left.make, row: left.row }, { make: right.make, row: right.row }])
  return {
    make: types => {
      const a = types.get(left.make), b = types.get(right.make)
      const ka = physicalKind(a), kb = physicalKind(b)
      if (ka === undefined || kb === undefined) unsupported(`fillNull on physical ${ka === undefined ? a : b} input`)
      if (ka !== kb && ka !== "null" && kb !== "null") unsupported(incompatible)
      if (isWideType(a) && isWideType(b) && a !== b) {
        if (rightBig !== undefined && fitsWide(rightBig, a)) return left.make(types).fillNull(bigintLiteral(rightBig, a))
        if (leftBig !== undefined && fitsWide(leftBig, b)) return bigintLiteral(leftBig, b).fillNull(right.make(types))
        return unsupported("fillNull between Int64 and UInt64 without a lossless common type")
      }
      const value = left.make(types), fallback = right.make(types)
      if (ka === "number" && kb === "number" && a !== b) return value.cast(pl.Float64).fillNull(fallback.cast(pl.Float64))
      if (ka === "string" && kb === "string" && (a === "Categorical" || a === "Enum" || b === "Categorical" || b === "Enum")) {
        return value.cast(pl.String).fillNull(fallback.cast(pl.String))
      }
      return value.fillNull(fallback)
    },
    row: left.row || right.row,
  }
}

export function predicate(node: ScalarNode, input: Shape, checks: Checks, phase: "row" | "group" = "row"): Scalar {
  const value = scalar(node, input, checks, phase)
  if (value.kind === "null") return { make: nullPredicate, row: false, kind: "boolean" }
  if (value.kind !== undefined && value.kind !== "boolean") invalid("Expected a boolean expression")
  return value
}

export function scalar(node: ScalarNode, input: Shape, checks: Checks, phase: "row" | "group" = "row"): Scalar {
  switch (node?._tag) {
    case "Field": {
      if (phase === "group") invalid(`Field ${JSON.stringify(node.key)} must be aggregated in a group expression`)
      return column(node, input)
    }
    case "Literal": {
      const { value } = node
      const kind = typeof value
      if (kind === "bigint") unsupported("bigint literals")
      if (typeof value === "string" && !value.isWellFormed()) unsupported("ill-formed string literals")
      if (value === null) return { make: () => pl.lit(null), row: false, kind: "null" }
      if (kind === "number" || kind === "string" || kind === "boolean") return { make: () => pl.lit(value), row: false, kind }
      return invalid("Expected a scalar literal")
    }
    case "Time": {
      const value = scalar(node.value, input, checks, phase)
      const typed = operand(value, node.operator === "localDate" ? "number" : "string", node.operator, checks)
      return prepareTime(node, typed, input, checks, phase)
    }
    case "Unary": {
      const { operator } = node
      if (operator === "trim" || operator === "upper" || operator === "lower" || operator === "abs") {
        const value = scalar(node.value, input, checks, phase)
        return transformValue(operator, operand(value, operator === "abs" ? "number" : "string", operator, checks))
      }
      if (operator === "exp" && input.bindings) {
        const value = scalar(node.value, input, checks, phase)
        return { row: value.row, kind: "number", make: types => value.make(types).cast(pl.Float64).exp() }
      }
      if (operator === "log" || operator === "exp" || operator === "sqrt") {
        if (phase === "group") unsupported(`${operator} on a summary. Apply it in a subsequent row projection.`)
        if (input.windowOperand) unsupported(`${operator} inside a window operand. Project the value first.`)
        return numericUnary(operator, scalar(node.value, input, checks, phase), input, checks)
      }
      if (operator !== "isNull" && operator !== "isNotNull" && operator !== "asString") unsupported(operator)
      const value = scalar(node.value, input, checks, phase)
      if (operator === "asString") {
        checkPhysicalTypes(checks, [value])
        return {
          make: types => {
            const expr = value.make(types)
            // Native conversion of wide integers avoids the lossy JS number representation of Int64.
            const physical = types.get(value.make)
            if (physical === "Int64" || physical === "UInt64") return expr.cast(pl.String)
            return expr.mapBatches(series => pl.Series(
              "value", series.toArray().map(item => item == null ? null : String(item)), pl.String,
            ), { returnType: pl.String, isElementwise: true })
          },
          row: value.row, kind: "string",
        }
      }
      return { make: types => value.make(types)[operator](), row: value.row, kind: "boolean" }
    }
    case "IsIn": return isIn(node, input, checks, phase)
    case "Binary": {
      const { operator } = node
      switch (operator) {
        case "and": case "or": {
          const left = predicate(node.left, input, checks, phase), right = predicate(node.right, input, checks, phase)
          return { make: types => left.make(types)[operator](right.make(types)), row: left.row || right.row, kind: "boolean" }
        }
        case "eq": case "gt": case "gte": case "lt": case "lte": {
          const left = scalar(node.left, input, checks, phase), right = scalar(node.right, input, checks, phase)
          if (left.kind === "null" || right.kind === "null") return { make: nullPredicate, row: false, kind: "boolean" }
          if (left.kind !== undefined && right.kind !== undefined && left.kind !== right.kind) {
            unsupported("comparison between different scalar types")
          }
          if (operator !== "eq" && (left.kind === "boolean" || right.kind === "boolean")) {
            unsupported("ordered boolean comparison")
          }
          const method = comparison[operator]
          checkPhysicalTypes(checks, [left, right])
          return {
            make: types => {
              const a = left.make(types), b = right.make(types)
              const result = a[method](b)
              const aNaN = canBeNaN(left, types) ? a.isNan().and(b.isNotNull()) : undefined
              const bNaN = canBeNaN(right, types) ? b.isNan().and(a.isNotNull()) : undefined
              const unordered = aNaN === undefined ? bNaN : bNaN === undefined ? aNaN : aNaN.or(bNaN)
              // The native comparison still handles null. NaN only forces false when both operands exist.
              return unordered === undefined ? result : pl.when(unordered).then(pl.lit(false)).otherwise(result)
            },
            row: left.row || right.row, kind: "boolean",
          }
        }
        case "fillNull": return fillNull(node.left, node.right, input, checks, phase)
        case "add": case "sub": case "mul": case "div": case "ratio": {
          const left = scalar(node.left, input, checks, phase), right = scalar(node.right, input, checks, phase)
          if (left.kind === "null" || right.kind === "null") {
            return { make: () => pl.lit(null).cast(pl.Float64), row: false, kind: "number" }
          }
          if ((left.kind !== undefined && left.kind !== "number") || (right.kind !== undefined && right.kind !== "number")) {
            unsupported("non-numeric arithmetic")
          }
          // Variable denominators can be zero. Polars returns Infinity rather than Frame's DataViolation.
          if (operator === "div" && !input.bindings && (node.right._tag !== "Literal" || node.right.value === 0)) {
            unsupported("div with variable or zero denominator")
          }
          if (operator === "ratio") return {
            make: types => {
              const a = left.make(types), b = right.make(types)
              return pl.when(b.eq(0)).then(pl.lit(null).cast(pl.Float64)).otherwise(a.cast(pl.Float64).div(b.cast(pl.Float64)))
            },
            row: left.row || right.row, kind: "number",
          }
          return {
            make: types => left.make(types).cast(pl.Float64)[operator](right.make(types).cast(pl.Float64)),
            row: left.row || right.row, kind: "number",
          }
        }
        default: return unsupported(operator)
      }
    }
    case "Aggregate": return phase === "group" ? aggregate(node, input, checks)
      : invalid("An aggregate cannot be used in a row expression")
    case "Window": return input.windowValue?.(node) ?? invalid("A window expression cannot be used in a row expression")
    case "IfElse": {
      const when = predicate(node.when, input, checks, phase)
      const truth = (types: PhysicalTypes) => when.make(types).fillNull(pl.lit(false))
      const then = scalar(node.then, phase === "row" ? branch(input, truth) : input, checks, phase)
      const otherwise = scalar(node.otherwise, phase === "row" ? branch(input, types => truth(types).not()) : input, checks, phase)
      if (then.kind !== undefined && otherwise.kind !== undefined && then.kind !== otherwise.kind
        && then.kind !== "null" && otherwise.kind !== "null") {
        unsupported("ifElse between different scalar types")
      }
      if (then.kind === undefined || otherwise.kind === undefined) {
        checks.push(async (frame, types) => {
          // A zero-row projection resolves the physical branch types without collecting data rows.
          const { then: left, otherwise: right }: { then: DataType; otherwise: DataType } =
            (await frame.select([then.make(types).alias("then"), otherwise.make(types).alias("otherwise")]).limit(0).collect()).schema
          if (!left.equals(right) && left.variant !== "Null" && right.variant !== "Null"
            && !(numberTypes[left.variant] && numberTypes[right.variant])) unsupported("ifElse between different scalar types")
        })
      }
      const kind = then.kind === "null" ? otherwise.kind : then.kind
      return {
        make: types => pl.when(when.make(types)).then(then.make(types)).otherwise(otherwise.make(types)),
        row: when.row || then.row || otherwise.row,
        ...(kind === undefined ? {} : { kind }),
      }
    }
    default: return invalid("Unknown Frame expression")
  }
}

export function groupScalar(node: ScalarNode, input: Shape, checks: Checks): Scalar {
  return scalar(node, input, checks, "group")
}

function aggregate(node: ScalarNode, input: Shape, checks: Checks): Scalar {
  if (node._tag === "Field") invalid(`Field ${JSON.stringify(node.key)} must be aggregated in a group expression`)
  if (node._tag === "Window") invalid("A window expression cannot be used in a group expression")
  if (node._tag !== "Aggregate") unsupported("frame.summarize")
  if (node.operator === "count") return { row: false, kind: "number", make: () => pl.len() }
  if (node.operator === "nUnique") {
    if (typeof node.includeNull !== "boolean") invalid("nUnique includeNull must be boolean")
    return nUnique(node.value, node.includeNull, input, checks)
  }
  if (node.operator === "countWhere" || node.operator === "share") {
    const test = predicate(node.value, input, checks)
    const counts = (types: PhysicalTypes) => {
      const expr = test.make(types)
      const yes = test.row ? expr.eq(true).sum()
        : pl.when(expr.eq(true)).then(pl.len()).otherwise(pl.lit(0))
      const known = test.row ? expr.isNotNull().sum()
        : pl.when(expr.isNotNull()).then(pl.len()).otherwise(pl.lit(0))
      return { yes, known }
    }
    return {
      row: false, kind: "number",
      make: node.operator === "countWhere" ? types => counts(types).yes : types => {
        const { yes, known } = counts(types)
        return pl.when(known.eq(0)).then(pl.lit(null).cast(pl.Float64)).otherwise(yes.cast(pl.Float64).div(known.cast(pl.Float64)))
      },
    }
  }
  if (node.operator === "min" || node.operator === "max") {
    const direction = node.operator
    const value = scalar(node.value, input, checks)
    checkPhysicalTypes(checks, [value])
    if (value.kind === undefined || value.kind === "number") checks.push(async (frame, types) => {
      if (canBeNaN(value, types) && (await frame.filter(value.make(types).isNan()).limit(1).collect()).height > 0) {
        throw new Frame.DataViolation({ rule: "unordered-aggregate-input", message: `NaN cannot be used in ${direction}` })
      }
    })
    return { row: false, make: types => pl.when(pl.len().gt(0)).then(value.make(types)[direction]()).otherwise(pl.lit(null)) }
  }
  if (node.operator === "sum" || node.operator === "mean") return sumOrMean(node.operator, node.value, input, checks)
  if (node.operator === "variance" || node.operator === "stdDev" || node.operator === "covariance" || node.operator === "correlation") {
    return moment(node, input, checks)
  }
  return unsupported(`agg.${node.operator}`)
}

function moment(node: MomentSpec, input: Shape, checks: Checks): Scalar {
  validateMoment(node)
  const x = scalar(node.value, input, checks)
  const y = "other" in node ? scalar(node.other, input, checks) : undefined
  const values = y ? [x, y] : [x]
  if (!values.some(value => value.row)) unsupported(`agg.${node.operator} on row-independent expressions`)
  checkPhysicalTypes(checks, values)
  checks.push(async (frame, types) => {
    let bad: pl.Expr | undefined
    for (const value of values) {
      const kind = value.kind ?? physicalKind(types.get(value.make))
      if (kind !== "number" && kind !== "null") unsupported(`agg.${node.operator} on non-numeric input`)
      if (!canBeNaN(value, types)) continue
      const invalid = value.make(types).isFinite().not()
      bad = bad ? bad.or(invalid) : invalid
    }
    if (!bad) return
    for (const value of values) bad = bad.and(value.make(types).isNotNull())
    if ((await frame.filter(bad).limit(1).collect()).height > 0) {
      throw new Frame.DataViolation({ rule: "non-finite-aggregate-input", message: `${node.operator} requires finite numbers` })
    }
  })
  return {
    row: false, kind: "number", make: types => {
      const a = x.make(types).cast(pl.Float64)
      const column = y ? pl.struct([a.alias("x"), y.make(types).cast(pl.Float64).alias("y")]) : a
      return column.mapBatches(series => {
        const totals = new Float64Moments()
        if (y) {
          const xs = series.struct.field("x").toArray(), ys = series.struct.field("y").toArray()
          for (let i = 0; i < xs.length; i++) {
            const x = xs[i], y = ys[i]
            if (typeof x === "number" && typeof y === "number") totals.add(x, y)
          }
        } else {
          for (const value of series.toArray() as Array<number | null>) if (value != null) totals.add(value)
        }
        return totals.finish(node)
      }, { returnType: pl.Float64, returnsScalar: true })
    },
  }
}

function nUnique(node: ScalarNode, includeNull: boolean, input: Shape, checks: Checks): Scalar {
  const result = (known: pl.Expr) => pl.when(pl.len().gt(0).and(known)).then(pl.lit(1)).otherwise(pl.lit(0))
  // A constant has no native value column, so even a bigint with no native width can be counted.
  if (node._tag === "Literal") {
    const { value } = node
    if (value != null && typeof value !== "boolean" && typeof value !== "string" && typeof value !== "number" && typeof value !== "bigint") {
      invalid("Expected a scalar literal")
    }
    return { row: false, kind: "number", make: () => result(pl.lit(includeNull || value != null)) }
  }
  const value = scalar(node, input, checks)
  checkPhysicalTypes(checks, [value])
  return {
    row: false, kind: "number",
    make: types => {
      const physical = types.get(value.make)
      if (value.kind === undefined && physicalKind(physical) === undefined) unsupported(`agg.nUnique on physical ${physical} input`)
      const expr = value.make(types)
      // Aggregate a constant only when an input row exists, including inside a group.
      if (!value.row) return result(includeNull ? pl.lit(true) : expr.isNotNull())
      return (includeNull ? expr : expr.dropNulls()).nUnique()
    },
  }
}

function sumOrMean(operation: "sum" | "mean", node: ScalarNode, input: Shape, checks: Checks): Scalar {
  const failure = () => new Frame.DataViolation({ rule: "non-finite-aggregate-input", message: `${operation} requires finite numbers` })
  const nullResult: Scalar = { row: false, kind: "number", make: () => pl.lit(null).cast(pl.Float64) }
  if (node._tag === "Literal" && typeof node.value === "number") {
    const literal = node.value
    if (!Number.isFinite(literal)) {
      checks.push(async frame => {
        if ((await frame.limit(1).collect()).height > 0) throw failure()
      })
      return nullResult
    }
    if (operation === "mean") {
      return {
        row: false, kind: "number",
        make: () => pl.when(pl.len().gt(0)).then(pl.lit(literal === 0 ? 0 : literal)).otherwise(pl.lit(null).cast(pl.Float64)),
      }
    }
    const unit = floatUnits(literal)
    return {
      row: false, kind: "number", make: () => pl.len().mapBatches(series => {
        if (series.len() === 0) return null
        const size = series.get(0) as number
        return size === 0 ? null : fromUnits(unit * BigInt(size), 1n)
      }, { returnType: pl.Float64, returnsScalar: true })
    }
  }

  const value = scalar(node, input, checks)
  if (value.kind === "null") return nullResult
  if (!value.row && value.kind === "number") unsupported(`agg.${operation} on row-independent expression`)
  if (operation === "sum" && value.kind !== undefined && value.kind !== "number") {
    unsupported("agg.sum on non-numeric expression")
  }
  checkPhysicalTypes(checks, [value])
  checks.push(async (frame, types) => {
    const physical = types.get(value.make)
    const floats = canBeNaN(value, types)
    if (!floats && (physical === "Null" || (physical !== undefined && numberTypes[physical]))) return
    const expr = value.make(types)
    const badInput = floats ? expr.isFinite().not() : expr.isNotNull()
    if ((await frame.filter(badInput).limit(1).collect()).height > 0) {
      if (physical === "Int64") unsupported(`agg.${operation} on Int64 values`)
      throw failure()
    }
  })
  return {
    row: false, kind: "number", make: types => {
      const physical = types.get(value.make)
      if (value.kind !== "number" && (physical === undefined || !numberTypes[physical])) return nullResult.make(types)
      return value.make(types).mapBatches(series => {
        let total: bigint | undefined
        for (const item of series.toArray()) {
          if (item == null) continue
          if (typeof item !== "number" || !Number.isFinite(item)) throw failure()
          total = (total ?? 0n) + floatUnits(item)
        }
        if (total === undefined) return null
        const denominator = operation === "mean" ? BigInt(series.len() - series.nullCount()) : 1n
        return fromUnits(total, denominator)
      }, { returnType: pl.Float64, returnsScalar: true })
    }
  }
}
