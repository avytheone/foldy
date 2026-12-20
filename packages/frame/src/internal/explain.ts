import type { Expr, ExprPhase } from "../expr.ts"
import { expressionNode, type ScalarNode } from "./expression.ts"
import { filtersLeft } from "./join.ts"
import type { Columns, Plan } from "./plan.ts"
import { schemaColumns } from "./table.ts"

export interface PlanNodeView {
  readonly id: string
  readonly kind: string
  readonly name?: string
  readonly inputs: ReadonlyArray<string>
  readonly fields: ReadonlyArray<string>
}

export interface PlanView {
  readonly root: string
  readonly nodes: ReadonlyArray<PlanNodeView>
  readonly requires: ReadonlyArray<string>
}

type Node = Plan<unknown, unknown>
type Fields = ReadonlyArray<string>
const empty: readonly [] = Object.freeze([])
const diffFields: Fields = Object.freeze(["kind", "key", "before", "after"])

function dependencies(plan: Node): ReadonlyArray<Node> {
  switch (plan._tag) {
    case "Rows":
    case "Stream":
    case "External":
    case "Materialized":
      return empty
    case "Join": return [plan.left, plan.right]
    case "Diff": return [plan.before, plan.after]
    case "Concat": return plan.inputs
    default: return [plan.input]
  }
}

function kindOf(plan: Node): string {
  switch (plan._tag) {
    case "Rows": return plan.origin ?? "fromRows"
    case "Stream": return "fromStream"
    case "External": return plan.source.kind
    case "Materialized": return "materialize"
    case "Arithmetic": return "withArithmetic"
    default: {
      const tag = plan._tag === "Step" ? plan.operation._tag : plan._tag
      return tag[0]!.toLowerCase() + tag.slice(1)
    }
  }
}

function addNames(fields: Set<string>, names: ReadonlyArray<string>): void {
  // JavaScript callers may pass malformed options. Still report the names we can infer.
  if (Array.isArray(names)) for (const name of names) if (typeof name === "string") fields.add(name)
}

function projectedFields(previous: Fields, columns: Columns<ExprPhase>): Fields {
  if (columns.length === 0) return previous
  const output = new Set(previous)
  for (const [name] of columns) output.add(name)
  return output.size === previous.length ? previous : [...output]
}

function fieldsOf(plan: Node, inputFields: (node: Node) => Fields): Fields {
  switch (plan._tag) {
    case "Stream":
    case "Rows": {
      const names = plan.schema && schemaColumns(plan.schema, "known")
      return names === undefined || names.size === 0 ? empty : [...names]
    }
    case "External": return plan.source.columns.length === 0 ? empty : [...plan.source.columns]
    case "Materialized": return plan.columns === undefined ? empty : [...plan.columns]
    case "Diff": return diffFields
    case "Distinct": {
      if (plan.fields.length === 0) return inputFields(plan.input)
      const fields = new Set<string>()
      addNames(fields, plan.fields)
      return [...fields]
    }
    case "Join": {
      const left = inputFields(plan.left)
      if (filtersLeft(plan.options.how)) return left
      const right = inputFields(plan.right)
      if (right.length === 0) return left
      const keys = new Set(plan.options.on)
      let fields: Set<string> | undefined
      for (const name of right) if (!keys.has(name)) (fields ??= new Set(left)).add(name)
      return fields === undefined || fields.size === left.length ? left : [...fields]
    }
    case "Concat": {
      const first = plan.inputs.length === 0 ? empty : inputFields(plan.inputs[0]!)
      let fields: Set<string> | undefined
      for (let i = 1; i < plan.inputs.length; i++) {
        const next = inputFields(plan.inputs[i]!)
        if (next === first || next.length === 0) continue
        const output = fields ??= new Set(first)
        for (const name of next) output.add(name)
      }
      return fields === undefined || fields.size === first.length ? first : [...fields]
    }
    case "Pivot": {
      const fields = new Set<string>()
      addNames(fields, plan.options.index)
      addNames(fields, plan.options.levels)
      return [...fields]
    }
    case "Unpivot": {
      const { columns, namesTo, valuesTo } = plan.options
      const removed = new Set(Array.isArray(columns) ? columns : empty)
      const fields = new Set<string>()
      for (const name of inputFields(plan.input)) if (!removed.has(name)) fields.add(name)
      if (typeof namesTo === "string") fields.add(namesTo)
      if (typeof valuesTo === "string") fields.add(valuesTo)
      return [...fields]
    }
    case "GroupBy": return projectedFields(empty, plan.keys)
    case "Slice":
    case "TakeAt":
    case "Loc":
    case "DropDuplicates":
    case "Arithmetic": return inputFields(plan.input)
    case "Float64Projection": {
      const previous = inputFields(plan.input)
      switch (plan.projection._tag) {
        case "Select": return projectedFields(empty, plan.projection.columns.entries)
        case "Extend": return projectedFields(previous, plan.projection.columns.entries)
        case "Invalid": return previous
      }
    }
    case "Step": {
      const { operation } = plan
      switch (operation._tag) {
        case "Select": return projectedFields(empty, operation.columns)
        case "Summarize": return projectedFields(operation.keys === null ? empty : inputFields(plan.input), operation.columns)
        case "RequireValues": {
          const previous = inputFields(plan.input)
          const known = new Set(previous)
          addNames(known, operation.fields)
          return known.size === previous.length ? previous : [...known]
        }
        case "Derive":
        case "Window":
          return projectedFields(inputFields(plan.input), operation.columns)
        default: return inputFields(plan.input)
      }
    }
  }
}

function* expressionsOf(plan: Node): Iterable<Expr<unknown, ExprPhase>> {
  if (plan._tag === "GroupBy") {
    for (const [, key] of plan.keys) yield key
  } else if (plan._tag === "Float64Projection" && plan.projection._tag !== "Invalid") {
    if (plan.projection._tag === "Extend") {
      for (const [, value] of plan.projection.bindings.entries) yield value
    }
    for (const [, value] of plan.projection.columns.entries) yield value
  } else if (plan._tag === "Step") {
    const op = plan.operation
    if (op._tag === "Filter") yield op.predicate
    if (op._tag === "OrderBy") for (const key of op.keys) yield key.expression
    if (op._tag === "Window") {
      yield* op.partitionBy
      if (op.orderBy) for (const key of op.orderBy) yield key.expression
    }
    if ("columns" in op) for (const [, value] of op.columns) yield value
  }
}

function requireExpressionOperators(plan: Node, requires: Set<string>, seen: Set<ScalarNode>): void {
  const pending: ScalarNode[] = []
  for (const expression of expressionsOf(plan)) {
    const root = expression?.[expressionNode]
    if (root === undefined) continue
    pending.push(root)
    while (pending.length > 0) {
      const node = pending.pop()!
      if (seen.has(node)) continue
      seen.add(node)
      switch (node._tag) {
        case "Aggregate":
          requires.add(`agg.${node.operator}`)
          if (node.operator === "weightedMean") pending.push(node.weight)
          if (node.operator === "covariance" || node.operator === "correlation") pending.push(node.other)
          if (node.operator !== "count") pending.push(node.value)
          break
        case "Window":
          requires.add(`window.${node.operator}`)
          if (node.operator !== "rowNumber") pending.push(node.value)
          break
        case "Time":
          requires.add(`expr.${node.operator}`)
          pending.push(node.value)
          break
        case "Unary":
          if (node.operator === "trim" || node.operator === "upper" || node.operator === "lower" || node.operator === "abs") {
            requires.add(`expr.${node.operator}`)
          }
          pending.push(node.value)
          break
        case "IsIn":
          pending.push(node.value)
          break
        case "Binary":
          pending.push(node.right, node.left)
          break
        case "IfElse":
          pending.push(node.otherwise, node.then, node.when)
          break
      }
    }
  }
}

interface Visit {
  readonly plan: Node
  readonly inputs: ReadonlyArray<Node>
  next: number
}

export function explainPlan(plan: Plan<unknown, unknown>): PlanView {
  const nodes: PlanNodeView[] = []
  const byPlan = new Map<Node, PlanNodeView>()
  const requires = new Set<string>()
  const inputFields = (input: Node) => byPlan.get(input)!.fields
  let expressions: Set<ScalarNode> | undefined
  const stack: Visit[] = [{ plan, inputs: dependencies(plan), next: 0 }]

  // Postorder traversal in input order. The counter preserves repeated inputs without recursion.
  while (stack.length > 0) {
    const visit = stack[stack.length - 1]!
    const input = visit.inputs[visit.next]
    if (input !== undefined) {
      if (byPlan.has(input)) visit.next++
      else stack.push({ plan: input, inputs: dependencies(input), next: 0 })
      continue
    }

    const node = visit.plan
    const kind = kindOf(node)
    requires.add(node._tag === "External" ? kind : `frame.${kind}`)
    if (node._tag === "Join" && filtersLeft(node.options.how)) requires.add(`frame.join.${node.options.how}`)
    if (node._tag === "Arithmetic" || node.exact) requires.add("frame.exact-rational")
    if (node._tag === "Step" || node._tag === "GroupBy" || node._tag === "Float64Projection") {
      requireExpressionOperators(node, requires, expressions ??= new Set())
    }
    const name = node._tag === "Step" && node.operation._tag === "Filter" ? node.operation.name : undefined
    const view: PlanNodeView = {
      id: `n${nodes.length}`,
      kind,
      ...(name !== undefined && { name }),
      inputs: visit.inputs.length === 0 ? empty : visit.inputs.map(dependency => byPlan.get(dependency)!.id),
      fields: fieldsOf(node, inputFields),
    }
    byPlan.set(node, view)
    nodes.push(view)
    stack.pop()
  }

  return { root: byPlan.get(plan)!.id, nodes, requires: [...requires] }
}
