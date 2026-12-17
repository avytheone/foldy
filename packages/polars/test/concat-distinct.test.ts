import { mkdtemp, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { afterAll, beforeAll, describe, expect, it } from "vitest"
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import type { Plan } from "@foldy/frame/adapter"
import pl from "nodejs-polars"
import { compile } from "../src/compiler.ts"
import { Polars } from "../src/index.ts"

const run = <A, E>(effect: Effect.Effect<A, E, Frame.Executor>) => Effect.runPromise(effect.pipe(Effect.provide(Polars.layer)))
const local = <A extends object>(frame: Frame<A>) => Effect.runPromise(Frame.collect(frame).pipe(Effect.provide(Frame.local)))
const failure = (effect: Effect.Effect<unknown, unknown, Frame.Executor>) => run(effect.pipe(Effect.flip))

type Row = { route: string | null; n: number | null; flag: boolean | null }
const rows: Row[] = [
  { route: "B", n: 2, flag: true },
  { route: null, n: 0, flag: false },
  { route: "B", n: 2, flag: true },
  { route: null, n: 0, flag: false },
  { route: "A", n: null, flag: null },
  { route: "B", n: 3, flag: true },
  { route: "", n: 0, flag: false },
  { route: "A", n: null, flag: null },
]
const more: Row[] = [{ route: "C", n: 4, flag: true }, rows[0]!]
const columns = { route: true, n: true, flag: true } as const
let dir: string
let first: Frame<Row>, second: Frame<Row>, empty: Frame<Row>

function parquet<A extends object>(name: string, data: pl.DataFrame, names: { readonly [K in keyof A]-?: true }): Frame<A> {
  const path = join(dir, `${name}.parquet`)
  data.writeParquet(path)
  return Polars.scanParquet<A>(path, names)
}

function data(input: Row[]) {
  return pl.DataFrame({
    route: pl.Series("route", input.map(row => row.route), pl.String),
    n: pl.Series("n", input.map(row => row.n), pl.Float64),
    flag: pl.Series("flag", input.map(row => row.flag), pl.Bool),
  })
}

beforeAll(async () => {
  dir = await mkdtemp(join(tmpdir(), "frame-polars-combine-"))
  first = parquet<Row>("first", data(rows), columns)
  // Physical AND declared column orders differ; neither should change values.
  second = parquet<Row>("second", data(more).select("flag", "n", "route"), { flag: true, n: true, route: true })
  empty = parquet<Row>("empty", data([]), columns)
})
afterAll(async () => { if (dir) await rm(dir, { recursive: true, force: true }) })

describe("concat", () => {
  it("keeps input order, duplicates and values with reordered column names", async () => {
    const query = Frame.concat(first, second)
    await run(Frame.check(query))
    expect(await run(Frame.collect(query))).toEqual(await local(Frame.concat(Frame.fromRows(rows), Frame.fromRows(more))))
    expect(await run(Frame.collect(query))).toEqual([...rows, ...more])
    expect(await run(Frame.preview(query, { rows: rows.length + 1 }))).toEqual([...rows, more[0]])
    expect(await run(Frame.collect(query.pipe(Frame.limit(rows.length + 1))))).toEqual([...rows, more[0]])
    expect(await failure(Frame.collect(query, { maxRows: rows.length }))).toMatchObject({ _tag: "OutputLimitExceeded" })
  })

  it("handles one input, repeated inputs, nested concat and empty inputs", async () => {
    expect(await run(Frame.collect(Frame.concat(first)))).toEqual(rows)
    expect(await run(Frame.collect(Frame.concat(first, first)))).toEqual([...rows, ...rows])
    expect(await run(Frame.collect(Frame.concat(empty, Frame.concat(first, empty), second, empty)))).toEqual([...rows, ...more])
    expect(await run(Frame.collect(Frame.concat(empty, empty)))).toEqual([])
  })

  it("compiles transformations and grouped summaries both before and after branching", async () => {
    const branch = (input: Frame<Row>) => input.pipe(
      Frame.requireValues("n"),
      Frame.where($ => $.n.gt(0)),
      Frame.derive($ => ({ n: $.n.add(1) })),
      Frame.groupBy($ => ({ route: $.route })),
      Frame.summarize($ => ({ total: Frame.sum($.n) })),
    )
    const report = (a: Frame<Row>, b: Frame<Row>) => Frame.concat(branch(a), branch(b)).pipe(
      Frame.groupBy($ => ({ route: $.route })),
      Frame.summarize($ => ({ total: Frame.sum($.total), groups: Frame.count() })),
      Frame.orderBy($ => [$.route.asc()]),
    )
    expect(await run(Frame.collect(report(first, second)))).toEqual(await local(report(Frame.fromRows(rows), Frame.fromRows(more))))
    const uniqueSum = (a: Frame<Row>, b: Frame<Row>) => Frame.concat(a, b).pipe(
      Frame.distinct("route", "n"), Frame.requireValues("n"),
      Frame.summarize($ => ({ total: Frame.sum($.n), count: Frame.count() })),
    )
    expect(await run(Frame.collect(uniqueSum(first, second)))).toEqual(await local(uniqueSum(Frame.fromRows(rows), Frame.fromRows(more))))
  })

  it("checks all declared names without opening any files, even under limit(0)", async () => {
    const missing = Polars.scanParquet<Row>(join(dir, "not-created.parquet"), columns)
    await run(Frame.check(Frame.concat(missing, missing).pipe(Frame.distinct("route"), Frame.limit(0))))
    const different = Polars.scanParquet<{ route: string; other: number }>(join(dir, "also-missing.parquet"), { route: true, other: true })
    const query = Frame.concat(missing, different).pipe(Frame.limit(0))
    expect(await failure(Frame.check(query))).toBeInstanceOf(Frame.InvalidPlan)
    expect(await failure(Frame.collect(query))).toBeInstanceOf(Frame.InvalidPlan)
    const fewer = missing.pipe(Frame.select($ => ({ route: $.route })))
    expect(await failure(Frame.check(Frame.concat(missing, fewer)))).toBeInstanceOf(Frame.InvalidPlan)
    expect(await failure(Frame.check(Frame.concat(missing, Frame.fromRows(rows))))).toBeInstanceOf(Frame.UnsupportedOperation)
  })

  it("accepts names aligned by select", async () => {
    const aligned = second.pipe(Frame.select($ => ({ route: $.route, n: $.n, flag: $.flag })))
    expect(await run(Frame.collect(Frame.concat(first, aligned)))).toEqual([...rows, ...more])
  })

  it("aligns Null and losslessly widens JS-number physical types", async () => {
    const small = parquet<{ n: number }>("int32", pl.DataFrame({ n: pl.Series("n", [1, -2147483648], pl.Int32) }), { n: true })
    const wide = parquet<{ n: number }>("float64", pl.DataFrame({ n: pl.Series("n", [0.5, Number.MIN_VALUE], pl.Float64) }), { n: true })
    const unsigned = parquet<{ n: number }>("uint32", pl.DataFrame({ n: pl.Series("n", [4294967295], pl.UInt32) }), { n: true })
    const absent = small.pipe(Frame.select(() => ({ n: Frame.literal(null) })))
    const stringNulls = first.pipe(Frame.select(() => ({ route: Frame.literal(null) })), Frame.limit(1))
    const strings = second.pipe(Frame.select($ => ({ route: $.route })))
    expect(await run(Frame.collect(Frame.concat(stringNulls, strings)))).toEqual([{ route: null }, ...more.map(({ route }) => ({ route }))])
    const query = Frame.concat(absent, small, unsigned, wide)
    expect(await run(Frame.collect(query))).toEqual([{ n: null }, { n: null }, { n: 1 }, { n: -2147483648 }, { n: 4294967295 }, { n: 0.5 }, { n: Number.MIN_VALUE }])
    expect(await run(Frame.collect(Frame.concat(absent, absent)))).toEqual([{ n: null }, { n: null }, { n: null }, { n: null }])
  })

  it("rejects incompatible physical types before preview, projection, limit or write", async () => {
    const numbers = first.pipe(Frame.select($ => ({ value: $.n, flag: $.flag })))
    const strings = second.pipe(Frame.select($ => ({ value: $.route, flag: $.flag })))
    const query = Frame.concat(numbers, strings)
    await run(Frame.check(query)) // check is intentionally schema-free
    for (const effect of [
      Frame.collect(query),
      Frame.preview(query, { rows: 0 }),
      Frame.collect(query.pipe(Frame.limit(0))),
      Frame.collect(query.pipe(Frame.select($ => ({ flag: $.flag })))),
      Frame.write(query, Frame.fileTarget("parquet", join(dir, "bad-concat.parquet"))),
    ]) expect(await failure(effect)).toBeInstanceOf(Frame.UnsupportedOperation)
    const big = parquet<{ n: bigint }>("bigint", pl.DataFrame({
      n: pl.Series("n", [9007199254740993n], pl.UInt64),
    }).lazy().select(pl.col("n").cast(pl.Int64)).collectSync(), { n: true })
    expect(await failure(Frame.collect(Frame.concat(first.pipe(Frame.select($ => ({ n: $.n }))), big)))).toBeInstanceOf(Frame.UnsupportedOperation)
  })

  it("rejects signed Int64: nodejs-polars rounds it when returning JS records", async () => {
    const values = [9007199254740992n, 9007199254740993n]
    const signed = parquet<{ n: bigint }>("signed-int64", pl.DataFrame({
      n: pl.Series("n", values, pl.UInt64),
    }).lazy().select(pl.col("n").cast(pl.Int64)).collectSync(), { n: true })
    await run(Frame.check(signed.pipe(Frame.distinct("n"))))
    for (const query of [signed.pipe(Frame.distinct("n")), Frame.concat(signed, signed)]) {
      expect(await failure(Frame.collect(query))).toBeInstanceOf(Frame.UnsupportedOperation)
    }
    // Native unique sees two different values, but toRecords rounds both to 9007199254740992.
    const unsigned = parquet<{ n: bigint }>("unsigned-int64", pl.DataFrame({
      n: pl.Series("n", [values[0], values[1], values[0]], pl.UInt64),
    }), { n: true })
    expect(await run(Frame.collect(unsigned.pipe(Frame.distinct("n"))))).toEqual(values.map(n => ({ n })))
    expect(await run(Frame.collect(Frame.concat(unsigned, unsigned)))).toEqual(
      [...values, values[0], ...values, values[0]].map(n => ({ n })),
    )
  })

  it("keeps runtime checks inside later branches even when output is limited", async () => {
    const bad = parquet<{ n: number }>("non-finite", pl.DataFrame({ n: pl.Series("n", [Infinity], pl.Float64) }), { n: true })
    const good = first.pipe(Frame.summarize($ => ({ total: Frame.sum($.n) })))
    const query = Frame.concat(good, bad.pipe(Frame.summarize($ => ({ total: Frame.sum($.n) })))).pipe(Frame.limit(0))
    await run(Frame.check(query))
    expect(await failure(Frame.collect(query))).toMatchObject({ _tag: "DataViolation", rule: "non-finite-aggregate-input" })
  })
})

describe("distinct", () => {
  it("deduplicates full rows, including nulls, in first-occurrence order", async () => {
    const query = first.pipe(Frame.distinct())
    expect(await run(Frame.collect(query))).toEqual(await local(Frame.fromRows(rows).pipe(Frame.distinct())))
    expect(await run(Frame.collect(query))).toEqual([rows[0], rows[1], rows[4], rows[5], rows[6]])
    expect(await run(Frame.collect(query.pipe(Frame.select($ => ({ route: $.route })))))).toEqual([
      { route: "B" }, { route: null }, { route: "A" }, { route: "B" }, { route: "" },
    ])
    expect(await run(Frame.collect(query))).toEqual(await run(Frame.collect(query))) // no state retained between executions
  })

  it("projects selected fields, keeps their order, and does not retain other columns", async () => {
    const query = Frame.concat(first, second).pipe(Frame.distinct("flag", "route"))
    const reference = Frame.concat(Frame.fromRows(rows), Frame.fromRows(more)).pipe(Frame.distinct("flag", "route"))
    const result = await run(Frame.collect(query))
    expect(result).toEqual(await local(reference))
    expect(Object.keys(result[0]!)).toEqual(["flag", "route"])
    expect(result).toEqual([
      { flag: true, route: "B" }, { flag: false, route: null }, { flag: null, route: "A" },
      { flag: false, route: "" }, { flag: true, route: "C" },
    ])
  })

  it("handles empty inputs, repeated nulls, and limits on either side", async () => {
    expect(await run(Frame.collect(empty.pipe(Frame.distinct())))).toEqual([])
    expect(await run(Frame.collect(empty.pipe(Frame.distinct("route"))))).toEqual([])
    const query = first.pipe(Frame.distinct("route"))
    expect(await run(Frame.preview(query, { rows: 3 }))).toEqual([{ route: "B" }, { route: null }, { route: "A" }])
    expect(await run(Frame.collect(query.pipe(Frame.limit(3))))).toEqual([{ route: "B" }, { route: null }, { route: "A" }])
    expect(await run(Frame.collect(first.pipe(Frame.limit(3), Frame.distinct("route"))))).toEqual([{ route: "B" }, { route: null }])
    expect(await run(Frame.collect(first.pipe(Frame.select(() => ({ n: Frame.literal(null) })), Frame.distinct())))).toEqual([{ n: null }])
  })

  it("matches local NaN, infinity and signed-zero equality, keeping the first zero", async () => {
    const values = [NaN, NaN, -0, 0, Infinity, -Infinity, Infinity, null]
    const input = parquet<{ n: number | null }>("special", pl.DataFrame({ n: pl.Series("n", values, pl.Float64) }), { n: true })
    const result = await run(Frame.collect(input.pipe(Frame.distinct("n"))))
    expect(result).toEqual(await local(Frame.fromRows(values.map(n => ({ n }))).pipe(Frame.distinct("n"))))
    expect(result).toHaveLength(5)
    expect(Object.is(result[1]!.n, -0)).toBe(true)
  })

  it("allows concat after distinct and expressions bound to the new output scope", async () => {
    const query = Frame.concat(first.pipe(Frame.distinct("n")), second.pipe(Frame.distinct("n"))).pipe(
      Frame.distinct(), Frame.requireValues("n"), Frame.derive($ => ({ twice: $.n.mul(2) })),
      Frame.where($ => $.twice.gt(0)), Frame.orderBy($ => [$.n.asc()]),
    )
    expect(await run(Frame.collect(query))).toEqual([{ n: 2, twice: 4 }, { n: 3, twice: 6 }, { n: 4, twice: 8 }])
  })

  it("rejects invalid selections and stale column scopes without file IO", async () => {
    const missing = Polars.scanParquet<Row>(join(dir, "missing-distinct.parquet"), columns)
    expect(await failure(Frame.check(missing.pipe(Frame.distinct("route", "route"))))).toBeInstanceOf(Frame.InvalidPlan)
    const unknown = { ...columns, missing: true } as const
    const dishonest = Polars.scanParquet<Row & { missing: number }>(join(dir, "never-opened.parquet"), unknown)
      .pipe(Frame.select($ => ({ route: $.route })))
    // Invalid JavaScript callers can still ask for a removed field.
    const removed = dishonest as Frame<{ route: string | null; missing: number }>
    expect(await failure(Frame.check(removed.pipe(Frame.distinct("missing"))))).toBeInstanceOf(Frame.InvalidPlan)
    let stale!: Frame.Expr<Row["n"]>
    const selected = missing.pipe(Frame.select($ => { stale = $.n; return { n: $.n } }))
    expect(await failure(Frame.check(Frame.concat(selected, selected).pipe(Frame.select(() => ({ n: stale })))))).toBeInstanceOf(Frame.InvalidPlan)
    expect(await failure(Frame.check(selected.pipe(Frame.distinct(), Frame.select(() => ({ n: stale })))))).toBeInstanceOf(Frame.InvalidPlan)
    await run(Frame.check(missing.pipe(Frame.distinct("route"))))
  })

  it("rejects nested equality explicitly, but permits selecting supported fields", async () => {
    const input = parquet<{ key: number; items: number[] }>("nested", pl.DataFrame({ key: [1, 1], items: [[1, 2], [1, 2]] }), { key: true, items: true })
    await run(Frame.check(input.pipe(Frame.distinct())))
    expect(await failure(Frame.collect(input.pipe(Frame.distinct())))).toBeInstanceOf(Frame.UnsupportedOperation)
    expect(await run(Frame.collect(input.pipe(Frame.distinct("key"))))).toEqual([{ key: 1 }])
    expect(await failure(Frame.collect(Frame.concat(input, input)))).toBeInstanceOf(Frame.UnsupportedOperation)
  })

  it("writes a nested concat/distinct query in stable order and reads it back", async () => {
    const query = Frame.concat(first.pipe(Frame.distinct()), Frame.concat(second, empty)).pipe(Frame.distinct("route", "n"))
    const path = join(dir, "combined.parquet")
    await run(Frame.write(query, Frame.fileTarget("parquet", path)))
    const result = Polars.scanParquet<Pick<Row, "route" | "n">>(path, { route: true, n: true })
    expect(await run(Frame.collect(result))).toEqual(await run(Frame.collect(query)))
  })
})

it("validates malformed tree nodes at compile time", () => {
  const input: Plan<never, never> = { _tag: "External", scope: Symbol(), source: { kind: "polars.parquet", location: "missing.parquet", columns: ["n"] } }
  expect(() => compile({ _tag: "Concat", scope: Symbol(), inputs: [] })).toThrow(Frame.InvalidPlan)
  for (const fields of [["n", "n"], [""], ["missing"], [null], null]) {
    expect(() => compile({ _tag: "Distinct", scope: Symbol(), input, fields } as Plan<never, never>)).toThrow(Frame.InvalidPlan)
  }
  expect(() => compile({ _tag: "Concat", scope: Symbol(), inputs: [input, { ...input, exact: true }] })).toThrow(Frame.UnsupportedOperation)
  expect(() => compile({ _tag: "Distinct", scope: Symbol(), input: { ...input, _tag: "GroupBy", input, keys: [] }, fields: [] })).toThrow(Frame.InvalidPlan)
})
