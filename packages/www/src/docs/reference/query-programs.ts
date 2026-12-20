import { example, localRows } from "./program.ts"

export const queryPrograms = [
  localRows("Frame.fromRows", `const Row = Schema.Struct({ n: Schema.NumberFromString })
const plan = Frame.fromRows([{ n: "4" }], { schema: Row })`,
  [{ n: 4 }], "Effect, Schema"),

  localRows("Frame.where", `const source = Frame.fromRows([{ n: 0 }, { n: null }, { n: 5 }])
const plan = source.pipe(Frame.where($ => $.n.gt(0)))`, [{ n: 5 }]),

  localRows("Frame.select", `const source = Frame.fromRows([{ id: 1, n: 5, note: "test" }])
const plan = Frame.select(source, $ => ({
  key: $.id,
  double: $.n.mul(2),
}))`, [{ key: 1, double: 10 }]),

  localRows("Frame.derive", `const source = Frame.fromRows([{ n: 2, price: 5 }])
const plan = source.pipe(Frame.derive($ => ({
  price: $.price.add(1),
  total: $.price.mul($.n),
})))`, [{ n: 2, price: 6, total: 10 }]),

  localRows("Frame.groupBy", `const readings = Frame.fromRows([
  { site: "B", x: 1 }, { site: "A", x: 3 }, { site: "B", x: 7 },
])
const plan = readings.pipe(
  Frame.groupBy($ => ({ sensor: $.site })),
  Frame.summarize($ => ({ peak: Frame.max($.x) })),
  Frame.orderBy($ => [$.sensor.asc()]),
)`, [{ sensor: "A", peak: 3 }, { sensor: "B", peak: 7 }]),

  localRows("Frame.summarize", `const data = Frame.fromRows([{ x: null }, { x: null }])
const plan = data.pipe(
  Frame.summarize($ => ({
    rows: Frame.count(),
    known: Frame.countWhere($.x.isNotNull()),
    mean: Frame.mean($.x),
  })),
)`, [{ rows: 2, known: 0, mean: null }]),

  localRows("Frame.window", `const readings = Frame.fromRows([
  { day: 2, x: null }, { day: 3, x: 0 }, { day: 1, x: 7 },
])
const lagged = readings.pipe(Frame.window({
  partitionBy: () => [],
  orderBy: $ => [$.day.asc()],
  derive: ($, w) => ({
    n: w.rowNumber(), prior: w.lag($.x), next: w.lead($.x, 2),
    past: w.forwardFill($.x), future: w.backwardFill($.x),
  }),
}))
const plan = lagged.pipe(Frame.window({
  partitionBy: () => [],
  frame: "whole-partition",
  derive: ($, w) => ({ peak: w.max($.x) }),
}))`, [
    { day: 2, x: null, n: 2, prior: 7, next: null, past: 7, future: 0, peak: 7 },
    { day: 3, x: 0, n: 3, prior: null, next: null, past: 0, future: 0, peak: 7 },
    { day: 1, x: 7, n: 1, prior: null, next: 0, past: 7, future: 7, peak: 7 },
  ]),

  example("Frame.stream Frame.fromStream", `import { Effect, Stream } from "effect"
import { Frame } from "@foldy/frame"

const plan = Frame.fromStream(Stream.make({ n: 2 }, { n: 5 }, { n: 8 }))
const read = Frame.stream(plan).pipe(
  Stream.take(2),
  Stream.map(row => row.n),
  Stream.runCollect,
  Effect.provide(Frame.local),
)
console.log(JSON.stringify(await Effect.runPromise(read)))`, [2, 5]),

  example("Frame.withMaterialized Frame.Materialized Frame.fromEffect", `import { Effect } from "effect"
import { Frame } from "@foldy/frame"

let reads = 0
const plan = Frame.fromEffect(Effect.sync(() => [{ n: ++reads }]))
const summarize = (snapshot: Frame.Materialized<{ n: number }>) => Effect.all([
  Frame.collect(snapshot),
  Frame.preview(snapshot, { rows: 1 }),
])
const report = Frame.withMaterialized(plan, summarize)
const rows = await Effect.runPromise(report.pipe(Effect.provide(Frame.local)))
console.log(JSON.stringify({ rows, reads }))`, { rows: [[{ n: 1 }], [{ n: 1 }]], reads: 1 }),
]
