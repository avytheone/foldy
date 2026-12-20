import { example } from "./program.ts"

const adapter = (symbols: string, imports: string, code: string, expected: unknown) =>
  example(symbols, 'import { ' + imports + ' } from "@foldy/frame/adapter"\n\n' + code, expected)

export const frameAdapterPrograms = [
  example("decodedStream", `import { Effect, Schema, Stream } from "effect"
import { Frame } from "@foldy/frame"
import { decodedStream } from "@foldy/frame/adapter"

const Row = Schema.Struct({ n: Schema.Number })
const plan = decodedStream(Stream.make({ n: 1 }), Row.ast)
const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))`, [{ n: 1 }]),
  example("external ExternalSource", `import { Frame } from "@foldy/frame"
import { external, type ExternalSource } from "@foldy/frame/adapter"

const source: ExternalSource = {
  kind: "archive", location: "batch-1", columns: ["n"],
}
const plan = external<{ n: number }>(source)
console.log(JSON.stringify(Frame.explain(plan).requires))`, ["archive"]),
  example("ColumnSchemas RequiredColumns", `import { Schema } from "effect"
import type { ColumnSchemas, RequiredColumns } from "@foldy/frame/adapter"

const fields = { n: Schema.NumberFromString } satisfies ColumnSchemas
const row: RequiredColumns<typeof fields> = { n: 3 }
console.log(JSON.stringify(row))`, { n: 3 }),
  example("rowExpressionScope RowExpressionScope ScopedColumns selectFloat64", `import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import {
  rowExpressionScope, selectFloat64, type RowExpressionScope, type ScopedColumns,
} from "@foldy/frame/adapter"

const input: RowExpressionScope<{ x: number }> = rowExpressionScope()
const columns: ScopedColumns = {
  scope: input.scope, entries: [["y", input.fields.x.mul(2)]],
}
const plan = selectFloat64(Frame.fromRows([{ x: 2 }]), columns)
const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))`, [{ y: 4 }]),
  example("extendFloat64", `import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { rowExpressionScope, extendFloat64 } from "@foldy/frame/adapter"

const input = rowExpressionScope<{ x: number }>()
const bound = rowExpressionScope<{ a: number }>()
const plan = extendFloat64(Frame.fromRows([{ x: 2 }]), {
  _tag: "Extend",
  bindings: { scope: input.scope, entries: [["a", input.fields.x]] },
  columns: { scope: bound.scope, entries: [["y", bound.fields.a.add(1)]] },
})
const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))`, [{ x: 2, y: 3 }]),
  example("expressionNode ScalarNode ExprValue Literal", `import { Frame } from "@foldy/frame"
import {
  expressionNode, type Literal, type ScalarNode, type ExprValue,
} from "@foldy/frame/adapter"

const n = 4 satisfies Literal
const expr = Frame.literal(n)
const node: ScalarNode = expr[expressionNode]
const expected: ExprValue<typeof expr> = n
console.log(JSON.stringify([node._tag, expected]))`, ["Literal", 4]),
  adapter("validateAddress Address", "validateAddress, type Address",
    `const address: Address = { _tag: "TakeAt", positions: [-1, 0] }
validateAddress(address, undefined)
console.log(JSON.stringify(address.positions))`, [-1, 0]),
  adapter("validateDropDuplicates", "validateDropDuplicates",
    `const options = { by: ["id"], keep: "first" } as const
validateDropDuplicates(options, new Set(["id"]))
console.log(JSON.stringify(options.keep))`, "first"),
  adapter("validateMoment MomentSpec", "validateMoment, type MomentSpec",
    `const spec: MomentSpec = {
  operator: "variance", ddof: 1,
  value: { _tag: "Literal", value: 3 },
}
validateMoment(spec)
console.log(JSON.stringify(spec.ddof))`, 1),
  adapter("validateWindowNode", "validateWindowNode, type ScalarNode", `const owner = Symbol()
const node: ScalarNode = { _tag: "Window", operator: "rowNumber", owner }
validateWindowNode(node, owner)
console.log(JSON.stringify(node.operator))`, "rowNumber"),
  adapter("validateJoin", "validateJoin",
    `const columns = validateJoin(
  { on: ["id"], how: "left", cardinality: "many-to-one" },
  new Set(["id", "n"]), new Set(["id", "city"]),
)
console.log(JSON.stringify(Array.from(columns ?? [])))`, ["id", "n", "city"]),
  example("validateMembership", `import { Frame } from "@foldy/frame"
import { validateMembership } from "@foldy/frame/adapter"

try {
  validateMembership([NaN])
} catch (error) {
  if (!(error instanceof Frame.InvalidPlan)) throw error
  console.log(JSON.stringify(error._tag))
}`, "InvalidPlan"),
  adapter("floatUnits fromUnits", "floatUnits, fromUnits",
    `const sum = floatUnits(4) + floatUnits(6)
console.log(JSON.stringify(fromUnits(sum, 2n)))`, 5),
  adapter("nearestRankIndex", "nearestRankIndex",
    `console.log(JSON.stringify(nearestRankIndex(25, 7 / 25)))`, 6),
  adapter("interpolateFinite", "interpolateFinite",
    `const midpoint = interpolateFinite(-1e308, 1e308, 0.5)
console.log(JSON.stringify(midpoint))`, 0),
  adapter("Float64Moments", "Float64Moments",
    `const state = new Float64Moments()
state.add(1, 2)
state.add(3, 6)
const gaps = new Float64Moments()
gaps.addDifference(3, 1)
const population = state.finish({
  operator: "variance", value: { _tag: "Literal", value: 1 }, ddof: 0,
})
console.log(JSON.stringify({
  count: state.count, mean: state.mean(), sampleVariance: state.variance(),
  difference: state.difference(gaps), population, sd: state.stdDev(0),
  covariance: state.covariance(), r: state.correlation(),
}))`, { count: 2, mean: 2, sampleVariance: 2, difference: 0, population: 1, sd: 1, covariance: 4, r: 1 }),
  adapter("Float64Moments.pairwise", "Float64Moments",
    `const state = Float64Moments.pairwise(2)
state.addBatch([[1, 2, 3], [3, 2, 1]], 0, 3)
console.log(JSON.stringify(state.pair(0, 1).correlation()))`, -1),
  example("QuantileSpec SeriesPlan", `import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import type { SeriesPlan, QuantileSpec } from "@foldy/frame/adapter"

const plan: SeriesPlan<number, never, never> = {
  _tag: "Values", values: [1, 3],
}
const spec: QuantileSpec = { p: 0.5, method: "linear", empty: "null" }
const read = Frame.Executor.use(engine => engine.quantile<never, never>(plan, spec))
const result = await Effect.runPromise(read.pipe(Effect.provide(Frame.local)))
console.log(JSON.stringify(result))`, 2),
  example("MaterializedPlan StoredTable Operation", `import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import type {
  Plan, MaterializedPlan, StoredTable, Operation,
} from "@foldy/frame/adapter"

const input: Plan<never, never> = {
  _tag: "Rows", scope: Symbol(), read: Effect.succeed([{ n: 1 }]),
}
const operation: Operation = { _tag: "Limit", rows: 1 }
const read = Effect.gen(function* () {
  const engine = yield* Frame.Executor
  const snapshot: MaterializedPlan = yield* engine.materialize({
    _tag: "Step", input, scope: Symbol(), operation,
  })
  const table: StoredTable = yield* snapshot.open
  return table.rows
})
const run = read.pipe(Effect.scoped, Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(run)))`, [{ n: 1 }]),
  example("Query", `import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import type { Query } from "@foldy/frame/adapter"

type Row = { site: string }
const source: Query<Row, null, never, never> =
  Frame.fromRows([{ site: "A" }, { site: "A" }])
const grouped: Query<Row, { site: string }, never, never> =
  source.pipe(Frame.groupBy($ => ({ site: $.site })))
const read = grouped.pipe(
  Frame.summarize(() => ({ n: Frame.count() })),
  Frame.collect, Effect.provide(Frame.local),
)
console.log(JSON.stringify(await Effect.runPromise(read)))`, [{ site: "A", n: 2 }]),
  example("Plan Output", `import { Effect, Layer } from "effect"
import { Frame } from "@foldy/frame"
import type { Plan, Output } from "@foldy/frame/adapter"

const calls: string[] = []
const log = <E, R>(plan: Plan<E, R>, output: Output) =>
  calls.push(plan._tag + "/" + output._tag)

const traced = Layer.effect(Frame.Executor,
  Frame.Executor.useSync(base => Frame.Executor.of({
    ...base,
    execute: (plan, out) => {
      log(plan, out)
      return base.execute(plan, out)
    },
  })),
).pipe(Layer.provide(Frame.local))

const rows = Frame.fromRows([{ id: 1 }])
const task = Effect.all([Frame.preview(rows, { rows: 1 }), Frame.collect(rows)])
await Effect.runPromise(task.pipe(Effect.provide(traced)))
console.log(JSON.stringify(calls))`, ["Rows/Preview", "Rows/Collect"]),
  example("NamedFilter", `import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import type { NamedFilter } from "@foldy/frame/adapter"

class Open extends Frame.Filter("lab/Open", {
  requires: { balance: Schema.Number },
  where: $ => $.balance.gt(0),
}) {}
const read = (filter: NamedFilter<{ balance: number }>) =>
  Frame.fromRows([{ balance: 0 }, { balance: 5 }]).pipe(
    Frame.where(filter), Frame.collect, Effect.provide(Frame.local),
  )
console.log(JSON.stringify(await Effect.runPromise(read(Open))))`, [{ balance: 5 }]),
  example("IndexAtom", `import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import type { IndexAtom } from "@foldy/frame/adapter"

const keys = [2, 1, 2] satisfies readonly IndexAtom[]
const read = Frame.fromRows([{ id: 1 }, { id: 2 }]).pipe(
  Frame.indexBy("id").loc(keys), Frame.collect, Effect.provide(Frame.local),
)
const rows = await Effect.runPromise(read)
console.log(JSON.stringify(rows.map(r => r.id)))`, [2, 1, 2]),
  example("LagWindow WholePartitionWindow", `import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import type { LagWindow, WholePartitionWindow } from "@foldy/frame/adapter"

const read = Frame.fromRows([{ t: 1, x: 7 }, { t: 2, x: 4 }]).pipe(
  Frame.window({
    partitionBy: () => [], orderBy: $ => [$.t.asc()],
    derive: ($, w: LagWindow) => ({ previous: w.lag($.x) }),
  }),
  Frame.window({
    partitionBy: () => [], frame: "whole-partition",
    derive: ($, w: WholePartitionWindow) => ({ peak: w.max($.x) }),
  }),
  Frame.select($ => ({ previous: $.previous, peak: $.peak })),
  Frame.collect, Effect.provide(Frame.local),
)
console.log(JSON.stringify(await Effect.runPromise(read)))`,
    [{ previous: null, peak: 7 }, { previous: 7, peak: 7 }]),
]
