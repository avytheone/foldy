import { mkdtemp, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { afterAll, beforeAll, describe, expect, it } from "vitest"
import { Effect } from "effect"
import { Agg, Columns, DataViolation, type Executor, Frame, Rows, InvalidPlan, Sink, UnsupportedOperation } from "@foldy/frame"
import type { Plan } from "@foldy/frame/adapter"
import pl from "nodejs-polars"
import { compile } from "../src/compiler.ts"
import { Polars } from "../src/index.ts"

const run = <A, E>(effect: Effect.Effect<A, E, Executor>) => Effect.runPromise(effect.pipe(Effect.provide(Polars.layer)))
const local = <A extends object>(frame: Frame<A>) => Effect.runPromise(Frame.collect(frame).pipe(Effect.provide(Frame.local)))
const failure = (effect: Effect.Effect<unknown, unknown, Executor>) => run(effect.pipe(Effect.flip))

let dir: string
function parquet<A extends object>(name: string, data: pl.DataFrame, columns: { readonly [K in keyof A]-?: true }): Frame<A> {
  const path = join(dir, `${name}.parquet`)
  data.writeParquet(path)
  return Polars.scanParquet<A>(path, columns)
}

type Left = { k: number | null; id: string }
type Right = { k: number | null; label: string }
const leftRows: Left[] = [{ k: 2, id: "first" }, { k: 1, id: "a" }, { k: null, id: "null" }, { k: 1, id: "b" }, { k: 3, id: "orphan" }]
const rightRows: Right[] = [{ k: 1, label: "ru" }, { k: null, label: "none" }, { k: 2, label: "two" }, { k: 1, label: "en" }]
let left: Frame<Left>, right: Frame<Right>
beforeAll(async () => {
  dir = await mkdtemp(join(tmpdir(), "frame-polars-join-"))
  left = parquet<Left>("left", pl.DataFrame(leftRows), { k: true, id: true })
  right = parquet<Right>("right", pl.DataFrame(rightRows), { k: true, label: true })
})
afterAll(async () => { if (dir) await rm(dir, { recursive: true, force: true }) })

describe("join", () => {
  it("matches local inner/left many-to-many order, values and null keys", async () => {
    for (const how of ["inner", "left"] as const) {
      const options = { on: ["k"], cardinality: "many-to-many", how } as const
      const query = left.pipe(Frame.join(right, options))
      await run(Frame.check(query))
      const expected = await local(Frame.fromRows(leftRows).pipe(Frame.join(Frame.fromRows(rightRows), options)))
      expect(await run(Frame.collect(query))).toEqual(expected)
      expect(Object.keys((await run(Frame.collect(query)))[0]!)).toEqual(["k", "id", "label"])
      expect(await run(Frame.preview(query, { rows: 3 }))).toEqual(expected.slice(0, 3))
      expect(await run(Frame.collect(query.pipe(Frame.limit(2))))).toEqual(expected.slice(0, 2))
      expect(await failure(Frame.collect(query, { maxRows: 2 }))).toMatchObject({ _tag: "OutputLimitExceeded" })
    }
  })

  it("checks promised uniqueness on either side before limit, preview, projection or write", async () => {
    const withDupes = ["one-to-one", "one-to-many", "many-to-one"] as const
    for (const cardinality of withDupes) {
      const query = left.pipe(Frame.join(right, { on: ["k"], how: "inner", cardinality }))
      await run(Frame.check(query))
      for (const effect of [
        Frame.collect(query), Frame.preview(query, { rows: 0 }), Frame.collect(query.pipe(Frame.limit(0))),
        Frame.collect(query.pipe(Columns.select($ => ({ id: $.id })))),
        Frame.write(query, Sink.file("parquet", join(dir, `duplicate-${cardinality}.parquet`))),
      ]) expect(await failure(effect)).toMatchObject({ _tag: "DataViolation", rule: "duplicate-join-key" })
    }
    const leftOnly = left.pipe(Frame.join(right.pipe(Rows.where($ => $.label.eq("two"))),
      { on: ["k"], how: "left", cardinality: "one-to-many" }))
    expect(await failure(Frame.collect(leftOnly))).toMatchObject({ _tag: "DataViolation", message: expect.stringContaining("left") })
    const rightOnly = left.pipe(Frame.limit(0), Frame.join(right, { on: ["k"], how: "inner", cardinality: "many-to-one" }))
    expect(await failure(Frame.collect(rightOnly))).toMatchObject({ _tag: "DataViolation", message: expect.stringContaining("right") })
  })

  it("ignores repeated null keys for uniqueness, fills unmatched right fields, and handles empty branches", async () => {
    const noDuplicates = left.pipe(Rows.where($ => $.k.isNull().or($.k.eq(2))))
    const rightNoDuplicates = right.pipe(Rows.where($ => $.k.isNull().or($.k.eq(2))))
    const query = noDuplicates.pipe(Frame.join(rightNoDuplicates, { on: ["k"], how: "left", cardinality: "one-to-one" }))
    expect(await run(Frame.collect(query))).toEqual(await local(Frame.fromRows(leftRows).pipe(
      Rows.where($ => $.k.isNull().or($.k.eq(2))),
      Frame.join(Frame.fromRows(rightRows).pipe(Rows.where($ => $.k.isNull().or($.k.eq(2)))),
        { on: ["k"], how: "left", cardinality: "one-to-one" }),
    )))
    const noRight = right.pipe(Frame.limit(0))
    expect(await run(Frame.collect(left.pipe(Frame.limit(1), Frame.join(noRight,
      { on: ["k"], how: "left", cardinality: "many-to-one" }))))).toEqual([{ k: 2, id: "first", label: null }])
    expect(await run(Frame.collect(left.pipe(Frame.limit(0), Frame.join(noRight,
      { on: ["k"], how: "inner", cardinality: "one-to-one" }))))).toEqual([])
  })

  it("validates keys, options, collisions, scopes and unsupported branches without file IO", async () => {
    const missing = Polars.scanParquet<Left>(join(dir, "missing-join.parquet"), { k: true, id: true })
    const missingRight = Polars.scanParquet<Right>(join(dir, "also-missing.parquet"), { k: true, label: true })
    await run(Frame.check(missing.pipe(Frame.join(missingRight, { on: ["k"], how: "left", cardinality: "one-to-one" }))))
    const overlap = missing.pipe(Frame.join(missing.pipe(Columns.select($ => ({ k: $.k, id: $.id }))),
      { on: ["k"], how: "left", cardinality: "many-to-many" }))
    expect(await failure(Frame.check(overlap))).toBeInstanceOf(InvalidPlan)
    const noKey = missing.pipe(Frame.join(missingRight as unknown as Frame<{ label: string; id: number }>,
      { on: ["id"], how: "inner", cardinality: "many-to-many" }))
    expect(await failure(Frame.check(noKey))).toBeInstanceOf(InvalidPlan)
    expect(await failure(Frame.check(missing.pipe(Frame.join(Frame.fromRows(rightRows),
      { on: ["k"], how: "inner", cardinality: "one-to-one" }))))).toBeInstanceOf(UnsupportedOperation)
    const base: Plan<never, never> = { _tag: "External", scope: Symbol(), source: { kind: "polars.parquet", location: "missing.parquet", columns: ["k"] } }
    for (const options of [
      { on: [], how: "inner", cardinality: "one-to-one" }, { on: ["k", "k"], how: "left", cardinality: "one-to-one" },
      { on: ["k"], how: "outer", cardinality: "one-to-one" }, { on: ["k"], how: "left", cardinality: "wrong" },
    ]) expect(() => compile({ _tag: "Join", scope: Symbol(), left: base, right: base, options } as Plan<never, never>)).toThrow(InvalidPlan)
  })

  it("widens compatible numeric keys without changing JS equality; rejects mismatched physical keys", async () => {
    const a = parquet<{ k: number; id: string }>("int-key", pl.DataFrame({ k: pl.Series("k", [1, 2], pl.Int32), id: ["a", "b"] }), { k: true, id: true })
    const b = parquet<{ k: number; label: string }>("float-key", pl.DataFrame({ k: pl.Series("k", [2, 1.5], pl.Float64), label: ["two", "half"] }), { k: true, label: true })
    const query = a.pipe(Frame.join(b, { on: ["k"], how: "left", cardinality: "one-to-one" }))
    expect(await run(Frame.collect(query))).toEqual([{ k: 1, id: "a", label: null }, { k: 2, id: "b", label: "two" }])
    const strings = parquet<{ k: string; label: string }>("string-key", pl.DataFrame({ k: ["1"], label: ["x"] }), { k: true, label: true })
    const mismatch = a.pipe(Frame.join(strings, { on: ["k"], how: "inner", cardinality: "many-to-many" }))
    await run(Frame.check(mismatch))
    for (const effect of [Frame.collect(mismatch), Frame.preview(mismatch, { rows: 0 }),
    Frame.collect(mismatch.pipe(Frame.limit(0))), Frame.collect(mismatch.pipe(Columns.select($ => ({ id: $.id }))))]) {
      expect(await failure(effect)).toBeInstanceOf(UnsupportedOperation)
    }
    const signed = parquet<{ k: bigint; label: string }>("signed-key", pl.DataFrame({
      k: pl.Series("k", [9007199254740993n], pl.UInt64), label: ["x"],
    }).lazy().withColumns(pl.col("k").cast(pl.Int64)).collectSync(), { k: true, label: true })
    expect(await failure(Frame.collect(signed.pipe(Frame.join(signed.pipe(Columns.select($ => ({ k: $.k }))),
      { on: ["k"], how: "inner", cardinality: "one-to-one" }))))).toBeInstanceOf(UnsupportedOperation)
  })

  it("uses JS key equality for NaN, signed zero and exact UInt64; rejects nested keys", async () => {
    const mixedLeft = parquet<{ k: number | null; id: string }>("special-left", pl.DataFrame({
      k: pl.Series("k", [NaN, -0, 0, Infinity, null, null], pl.Float64), id: ["nan", "negative", "positive", "infinite", "null1", "null2"],
    }), { k: true, id: true })
    const mixedRight = parquet<{ k: number | null; label: string }>("special-right", pl.DataFrame({
      k: pl.Series("k", [NaN, 0, Infinity, null, null], pl.Float64), label: ["N", "Z", "I", "missing1", "missing2"],
    }), { k: true, label: true })
    const query = mixedLeft.pipe(Frame.join(mixedRight, { on: ["k"], how: "left", cardinality: "many-to-one" }))
    const rows = await run(Frame.collect(query))
    const expected = await local(Frame.fromRows([
      { k: NaN, id: "nan" }, { k: -0, id: "negative" }, { k: 0, id: "positive" },
      { k: Infinity, id: "infinite" }, { k: null, id: "null1" }, { k: null, id: "null2" },
    ]).pipe(Frame.join(Frame.fromRows([
      { k: NaN, label: "N" }, { k: 0, label: "Z" }, { k: Infinity, label: "I" },
      { k: null, label: "missing1" }, { k: null, label: "missing2" },
    ]), { on: ["k"], how: "left", cardinality: "many-to-one" })))
    expect(rows).toEqual(expected)
    expect(Object.is(rows[1]!.k, -0)).toBe(true)
    expect(await failure(Frame.collect(mixedLeft.pipe(Frame.join(mixedRight,
      { on: ["k"], how: "inner", cardinality: "one-to-many" }))))).toMatchObject({ _tag: "DataViolation", rule: "duplicate-join-key" })
    const unsignedLeft = parquet<{ k: bigint; id: string }>("u64-left", pl.DataFrame({
      k: pl.Series("k", [9007199254740992n, 9007199254740993n], pl.UInt64), id: ["a", "b"],
    }), { k: true, id: true })
    const unsignedRight = parquet<{ k: bigint; label: string }>("u64-right", pl.DataFrame({
      k: pl.Series("k", [9007199254740993n], pl.UInt64), label: ["exact"],
    }), { k: true, label: true })
    expect(await run(Frame.collect(unsignedLeft.pipe(Frame.join(unsignedRight,
      { on: ["k"], how: "left", cardinality: "one-to-one" }))))).toEqual([
        { k: 9007199254740992n, id: "a", label: null }, { k: 9007199254740993n, id: "b", label: "exact" },
      ])
    const nested = parquet<{ k: number[]; id: string }>("nested-key", pl.DataFrame({ k: [[1], [2]], id: ["a", "b"] }), { k: true, id: true })
    expect(await failure(Frame.collect(nested.pipe(Frame.join(nested.pipe(Columns.select($ => ({ k: $.k }))),
      { on: ["k"], how: "inner", cardinality: "one-to-one" }))))).toBeInstanceOf(UnsupportedOperation)
  })

  it("supports composite keys, nested joins, transformations after join and writes", async () => {
    const first = parquet<{ route: string; day: number; count: number }>("composite-left", pl.DataFrame({
      route: ["A", "A", "B"], day: [1, 2, 1], count: [2, 3, 4],
    }), { route: true, day: true, count: true })
    const second = parquet<{ route: string; day: number; label: string }>("composite-right", pl.DataFrame({
      route: ["A", "B", "A"], day: [2, 1, 1], label: ["second", "third", "first"],
    }), { route: true, day: true, label: true })
    const report = first.pipe(Frame.join(second, { on: ["route", "day"], how: "left", cardinality: "one-to-one" }),
      Frame.groupBy($ => ({ route: $.route })), Frame.summarize($ => ({ sum: Agg.sum($.count) })),
      Frame.join(first.pipe(Frame.groupBy($ => ({ route: $.route })), Frame.summarize($ => ({ trips: Agg.count() }))),
        { on: ["route"], how: "inner", cardinality: "one-to-one" }), Rows.orderBy($ => [$.route.asc()]))
    const reference = Frame.fromRows([{ route: "A", day: 1, count: 2 }, { route: "A", day: 2, count: 3 }, { route: "B", day: 1, count: 4 }])
      .pipe(Frame.join(Frame.fromRows([{ route: "A", day: 2, label: "second" }, { route: "B", day: 1, label: "third" }, { route: "A", day: 1, label: "first" }]),
        { on: ["route", "day"], how: "left", cardinality: "one-to-one" }),
        Frame.groupBy($ => ({ route: $.route })), Frame.summarize($ => ({ sum: Agg.sum($.count) })),
        Frame.join(Frame.fromRows([{ route: "A", day: 1, count: 2 }, { route: "A", day: 2, count: 3 }, { route: "B", day: 1, count: 4 }])
          .pipe(Frame.groupBy($ => ({ route: $.route })), Frame.summarize($ => ({ trips: Agg.count() }))),
          { on: ["route"], how: "inner", cardinality: "one-to-one" }), Rows.orderBy($ => [$.route.asc()]))
    const expected = await local(reference)
    expect(await run(Frame.collect(report))).toEqual(expected)
    const path = join(dir, "joined.parquet")
    await run(Frame.write(report, Sink.file("parquet", path)))
    expect(await run(Frame.collect(Polars.scanParquet<(typeof expected)[number]>(path, { route: true, sum: true, trips: true })))).toEqual(expected)
  })
})
