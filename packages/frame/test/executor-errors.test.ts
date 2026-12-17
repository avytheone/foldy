import { expect, layer } from "@effect/vitest"
import { Effect, Layer, Schema, Stream } from "effect"
import { Frame } from "@foldy/frame"

// The archive supports quantiles but refuses raw records and snapshots.
const precise = new Frame.UnsupportedOperation({ operation: "frame.exact-rational" })
const noSnapshot = new Frame.UnsupportedOperation({ operation: "frame.materialize" })
const noRows = new Frame.ExportDenied({ message: "This archive does not export individual readings" })
const archive = Layer.effect(Frame.Executor, Frame.Executor.useSync(base => Frame.Executor.of({
  write: () => Effect.fail(noRows),
  check: plan => plan.exact ? Effect.fail(precise) : base.check(plan),
  execute: plan => Effect.fail(plan.exact ? precise : noRows),
  stream: plan => Stream.fail(plan.exact ? precise : noRows),
  materialize: plan => Effect.fail(plan.exact ? precise : noSnapshot),
  quantile: (series, spec) => series._tag === "Column" && series.input.exact
    ? Effect.fail(precise) : base.quantile(series, spec),
}))).pipe(Layer.provide(Frame.local))

const schema = Schema.Struct({ delay: Schema.Number })
const journal = (onRead: () => void) => Frame.fromStream(Stream.suspend(() => {
  onRead()
  return Stream.make({ delay: 4 }, { delay: 9 })
}), { schema })
const p90 = { method: "nearestRank", empty: "null" } as const

layer(archive)("Executor failures", it => {
  it.effect("check and execution identify unsupported operations before opening the source", () => Effect.gen(function*() {
    let reads = 0
    const plan = journal(() => { reads++ }).pipe(Frame.withArithmetic({ mode: "exact-rational", inputs: "binary64-exact" }))
    const operation = yield* Frame.check(plan).pipe(Effect.catchTag("UnsupportedOperation", error => Effect.succeed(error.operation)))
    expect(operation).toBe("frame.exact-rational")
    expect(Frame.explain(plan).requires).toContain(operation)
    expect(yield* Effect.flip(Frame.collect(plan))).toBe(precise)
    expect(yield* Effect.flip(Frame.preview(plan, { rows: 1 }))).toBe(precise)
    expect(yield* Effect.flip(Stream.runCollect(Frame.stream(plan)))).toBe(precise)
    expect(yield* Effect.flip(Frame.materialize(plan))).toBe(precise)
    expect(yield* Effect.flip(Frame.quantile(Frame.series(plan, $ => $.delay), 0.9, p90))).toBe(precise)
    expect(reads).toBe(0)
  }))

  it.effect("checks separately from export permissions and allows the permitted aggregate", () => Effect.gen(function*() {
    let reads = 0
    const plan = journal(() => { reads++ })
    const read = Frame.collect(plan, { maxRows: 2 })
    yield* Frame.check(plan)
    expect(yield* Effect.flip(read)).toBe(noRows)
    expect(yield* Effect.flip(Frame.write(plan, Frame.fileTarget("parquet", "archive.parquet")))).toBe(noRows)
    expect(yield* Effect.flip(Frame.preview(plan, { rows: 0 }))).toBe(noRows)
    const seen: number[] = []
    const reason = yield* Stream.runForEach(Frame.stream(plan), row => Effect.sync(() => { seen.push(row.delay) })).pipe(
      Effect.catchTag("ExportDenied", error => Effect.succeed(error.message)),
    )
    expect(reason).toBe(noRows.message)
    expect(seen).toEqual([])
    expect(yield* Effect.flip(Frame.materialize(plan))).toBe(noSnapshot)
    expect(reads).toBe(0)

    expect(yield* Frame.quantile(Frame.series(plan, $ => $.delay), 0.9, p90)).toBe(9)
    expect(reads).toBe(1)
    expect(yield* read.pipe(Effect.provide(Frame.local))).toEqual([{ delay: 4 }, { delay: 9 }])
    expect(reads).toBe(2)
  }))

  it.effect("preserves plan and source failures independently of executor policy", () => Effect.gen(function*() {
    const empty = Frame.fromRows<{ delay: number }>([])
    expect(yield* Effect.flip(Frame.check(empty.pipe(Frame.limit(-1))))).toMatchObject({ _tag: "InvalidPlan" })
    const offline = { _tag: "ArchiveOffline" } as const
    const input = Frame.fromStream(Stream.fail(offline), { schema })
    const value = Frame.quantile(Frame.series(input, $ => $.delay), 0.9, p90)
    expect(yield* Effect.flip(value)).toBe(offline)
  }))
})
