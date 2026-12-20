import { type ScalarNode, validateWindowNode } from "@foldy/frame/adapter"
import pl from "nodejs-polars"
import { nodeOf, scalar } from "./expressions.ts"
import { invalid, type Apply, type Checks, type MakeExpr, type Operation, type PhysicalType, type Scalar, type Shape } from "./shared.ts"

type WindowNode = Extract<ScalarNode, { _tag: "Window" }>
type OrderedNode = Exclude<WindowNode, { operator: "max" }>
type WindowStep = Extract<Operation, { _tag: "Window" }>

function compute(node: OrderedNode, column: pl.Expr): pl.Expr {
  switch (node.operator) {
    case "lag": return column.shift(node.offset)
    case "lead": return column.shift(-node.offset)
    case "forwardFill": return column.forwardFill()
    case "backwardFill": return column.backwardFill()
    case "rowNumber": return column.cumCount()
  }
}

/** Register window leaves while compiling derive. All temporary columns stay in the native plan. */
export function orderedWindow(operation: WindowStep, input: Shape, sort: Apply): { shape: Shape; apply: Apply } {
  const names = new Set([...input.names, ...operation.columns.map(([name]) => name)])
  let index = 0
  function temporary(): string {
    let name: string
    do name = `__foldy_window_${index++}`
    while (names.has(name))
    return name
  }

  const checks: Checks = []
  const partitions = operation.partitionBy.map(key => scalar(nodeOf(key), input, checks)).filter(key => key.row)
  const position = temporary()
  const operands = new Map<ScalarNode, string>()
  const argumentsByRow: MakeExpr[] = []
  const slots = new Map<OrderedNode, { name: string; source: string }>()
  function operand(node: ScalarNode): string {
    const existing = operands.get(node)
    if (existing !== undefined) return existing
    const value = scalar(node, { ...input, windowOperand: true }, checks)
    const source = temporary()
    operands.set(node, source)
    // Broadcast constants before shifting them too.
    argumentsByRow.push(types => value.make(types).alias(source))
    return source
  }

  function windowValue(node: WindowNode): Scalar {
    validateWindowNode(node, operation.owner)
    if (node.operator === "max") return invalid("A whole-partition maximum cannot appear in an ordered window")
    let slot = slots.get(node)
    if (slot === undefined) {
      const source = node.operator === "rowNumber" ? position : operand(node.value)
      slot = { name: temporary(), source }
      slots.set(node, slot)
    }
    const { name } = slot
    return { row: true, make: () => pl.col(name) }
  }

  return {
    shape: { ...input, windowValue },
    apply: async frame => {
      if (slots.size === 0) return frame
      const types = new Map<MakeExpr, PhysicalType>()
      for (const check of checks) await check(frame, types)
      // The stable sort orders even interleaved partitions. Restore the original
      // position before evaluating any subsequent filter, limit or projection.
      let ordered = await sort(frame.withRowIndex(position))
      if (argumentsByRow.length) ordered = ordered.withColumns(...argumentsByRow.map(make => make(types)))
      const [first, ...others] = partitions.map(key => key.make(types))
      const expressions = Array.from(slots, ([node, { name, source }]) => {
        const result = compute(node, pl.col(source))
        return (first === undefined ? result : result.over(first, ...others)).alias(name)
      })
      return ordered.withColumns(...expressions).sort(position)
    },
  }
}
