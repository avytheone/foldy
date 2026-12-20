import { Frame } from "@foldy/frame"
import { expressionNode, type ScalarNode } from "@foldy/frame/adapter"
import pl from "nodejs-polars"
import { groupScalar, nodeOf, predicate, scalar } from "./expressions.ts"
import { orderedWindow } from "./window.ts"
import { addName, canBeNaN, checkPhysicalTypes, invalid, unsupported, type Apply, type Checks, type MakeExpr, type Operation, type PhysicalType, type PhysicalTypes, type Scalar, type Shape } from "./shared.ts"

type Projection = ReadonlyArray<readonly [string, { readonly [expressionNode]: ScalarNode }]>
const MAX_ROWS = 0xffff_ffff // LazyDataFrame.limit passes the length to native slice as a u32.
const noPhysicalTypes: PhysicalTypes = new Map()

// JavaScript compares UTF-16 code units. Supplementary characters therefore
// sort before U+E000..U+FFFF. Give the two ranges ordered, disjoint prefixes
// only in the native sort expression. This also escapes the prefixes themselves.
function stringSortKey(expr: pl.Expr): pl.Expr {
  return expr.str.replaceAll("([\uE000-\uFFFF])", "\uE001$1")
    .str.replaceAll("([\u{10000}-\u{10FFFF}])", "\uE000$1")
}

function project(
  columns: Projection, input: Shape, names: Set<string>, operation: string,
  makeScalar: (node: ScalarNode, input: Shape, checks: Checks) => Scalar, checks: Checks,
): Scalar[] {
  return columns.map(([name, expression]) => {
    addName(names, name, operation)
    const { make, row } = makeScalar(nodeOf(expression), input, checks)
    return { make: types => make(types).alias(name), row }
  })
}

export function prepare(operation: Operation, input: Shape): { readonly apply: Apply; readonly names: ReadonlySet<string> } {
  const checks: Checks = []
  const checked = async (frame: pl.LazyDataFrame): Promise<PhysicalTypes> => {
    if (checks.length === 0) return noPhysicalTypes
    const types = new Map<MakeExpr, PhysicalType>()
    for (const check of checks) await check(frame, types)
    return types
  }
  switch (operation._tag) {
    case "Filter": {
      const { make } = predicate(nodeOf(operation.predicate), input, checks)
      return { apply: async frame => frame.filter(make(await checked(frame))), names: input.names }
    }
    case "Select": {
      if (operation.columns.length === 0) unsupported("frame.select")
      const names = new Set<string>()
      const expressions = project(operation.columns, input, names, "select", scalar, checks)
      // select with only scalars produces one row, not one value per input row.
      if (expressions.every(expression => !expression.row)) {
        const selected = [...names]
        return {
          apply: async frame => {
            const types = await checked(frame)
            return frame.withColumns(...expressions.map(({ make }) => make(types))).select(selected)
          }, names
        }
      }
      return {
        apply: async frame => {
          const types = await checked(frame)
          return frame.select(expressions.map(({ make }) => make(types)))
        }, names
      }
    }
    case "Summarize": {
      if (operation.columns.length === 0) unsupported("frame.summarize")
      const keyNames = new Set<string>()
      const keys = operation.keys === null ? null : project(operation.keys, input, keyNames, "groupBy", scalar, checks)
      if (keys !== null && (keys.length === 0 || keys.some(key => !key.row))) {
        unsupported("frame.groupBy")
      }
      const names = keys === null ? keyNames : new Set<string>()
      const values = project(operation.columns, input, names, "summarize", groupScalar, checks)
      if (keys !== null) {
        for (const name of keyNames) {
          // Frame can replace a key in the result; Polars would reject the duplicate name.
          if (names.has(name)) unsupported("frame.summarize")
          names.add(name)
        }
      }
      return {
        apply: async frame => {
          const types = await checked(frame)
          const summaries = values.map(({ make }) => make(types))
          return keys === null ? frame.select(summaries) : frame.groupBy(keys.map(({ make }) => make(types)), false).agg(...summaries)
        },
        names,
      }
    }
    case "OrderBy": {
      if (operation.keys.length === 0) invalid("orderBy requires at least one sort key")
      const keys: Scalar[] = [], descending: boolean[] = []
      for (const { expression, direction } of operation.keys) {
        if (direction !== "asc" && direction !== "desc") invalid("orderBy expects asc or desc")
        const key = scalar(nodeOf(expression), input, checks)
        keys.push(key)
        if (key.row) descending.push(direction === "desc")
      }
      checkPhysicalTypes(checks, keys)
      return {
        apply: async frame => {
          const types = await checked(frame)
          const sorts: pl.Expr[] = []
          let unordered: pl.Expr | undefined
          for (const key of keys) {
            const floats = canBeNaN(key, types)
            if (!key.row && !floats) continue
            const expr = key.make(types)
            if (key.row) {
              const text = key.kind === "string" || types.get(key.make) === "String"
              sorts.push(text ? stringSortKey(expr) : expr)
            }
            if (floats) {
              const next = expr.isNan()
              unordered = unordered === undefined ? next : unordered.or(next)
            }
          }
          if (unordered !== undefined && (await frame.filter(unordered).limit(1).collect()).height > 0) {
            throw new Frame.DataViolation({ rule: "unordered-sort-key", message: "NaN cannot be used as a sort key" })
          }
          return sorts.length === 0 ? frame : frame.sort(sorts, descending, true, true)
        },
        names: input.names,
      }
    }
    case "Limit": {
      const { rows } = operation
      if (!Number.isSafeInteger(rows) || rows < 0) invalid("limit must be a non-negative safe integer")
      if (rows > MAX_ROWS) unsupported("frame.limit")
      return { apply: frame => frame.limit(rows), names: input.names }
    }
    case "Derive": {
      if (operation.columns.length === 0) return { apply: frame => frame, names: input.names }
      const updated = new Set<string>()
      const expressions = project(operation.columns, input, updated, "derive", scalar, checks)
      return {
        // withColumns evaluates all expressions against the original row, including replaced fields.
        apply: async frame => {
          const types = await checked(frame)
          return frame.withColumns(...expressions.map(({ make }) => make(types)))
        },
        names: new Set([...input.names, ...updated]),
      }
    }
    case "RequireValues": {
      const { fields } = operation
      if (!Array.isArray(fields) || fields.length === 0) invalid("requireValues requires a non-empty list of column names")
      const selected = new Set<string>()
      for (const name of fields) {
        if (typeof name !== "string" || name.length === 0 || selected.has(name)) {
          invalid("requireValues requires unique non-empty string column names")
        }
        if (!input.names.has(name)) invalid(`requireValues input does not have column ${JSON.stringify(name)}`)
        selected.add(name)
      }
      return {
        apply: frame => frame.filter(fields.map(name => pl.col(name).isNotNull()).reduce((left, right) => left.and(right))),
        names: input.names,
      }
    }
    case "Window": {
      if (operation.orderBy === null) return unsupported("frame.window with whole-partition")
      const order = prepare({ _tag: "OrderBy", keys: operation.orderBy }, input)
      const window = orderedWindow(operation, input, order.apply)
      // Compile ordinary scalar operations around the window leaves against
      // their computed columns, with the original input fields still visible.
      const output = prepare({ _tag: "Derive", columns: operation.columns }, window.shape)
      return {
        names: output.names,
        apply: async frame => (await output.apply(await window.apply(frame))).select([...output.names]),
      }
    }
  }
}
