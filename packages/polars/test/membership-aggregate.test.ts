import { mkdtemp, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { Agg, Columns, type Executor, Expr, Frame, Rows, Sink } from "@foldy/frame"
import { rowExpressionScope } from "@foldy/frame/adapter"
import { Polars } from "@foldy/polars"
import { Effect } from "effect"
import pl from "nodejs-polars"
import { expect, test } from "vitest"

function run<A, E>(effect: Effect.Effect<A, E, Executor>, layer = Polars.layer) {
  return Effect.runPromise(effect.pipe(Effect.provide(layer)))
}

async function withParquet<A extends object>(
  data: pl.DataFrame, columns: { readonly [K in keyof A]-?: true },
  check: (source: Frame<A>, dir: string) => Promise<void>,
) {
  const dir = await mkdtemp(join(tmpdir(), "polars-membership-"))
  try {
    const path = join(dir, "source.parquet")
    data.writeParquet(path)
    await check(Polars.scanParquet<A>(path, columns), dir)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
}

test("membership compares Float32 without narrowing the request and preserves unknown predicates", () => {
  type Row = { id: string; n: number | null; text: string | number | null; flag: boolean | null }
  const data = pl.DataFrame([
    pl.Series("id", ["rounded", "zero", "nan", "missing"], pl.String),
    pl.Series("n", [0.1, -0, NaN, null], pl.Float32),
    pl.Series("text", ["1", "�", "", null], pl.String),
    pl.Series("flag", [true, false, true, null], pl.Bool),
  ])
  const project = (frame: Frame<Row>) => frame.pipe(Columns.select($ => ({
    rounded: $.n.isIn([0.1]), exact: $.n.isIn([Math.fround(0.1), 0]), empty: $.n.isIn([]),
    text: $.text.isIn([1, "", "\ud800"]), flag: $.flag.isIn([false]),
  })))
  const unmatched = (frame: Frame<Row>) => frame.pipe(
    Rows.where($ => $.n.isIn([Math.fround(0.1), -0]).eq(false)), Columns.select($ => ({ id: $.id })),
  )
  return withParquet<Row>(data, { id: true, n: true, text: true, flag: true }, async source => {
    const local = Frame.fromRows(data.toRecords() as Row[])
    const results = await run(Frame.collect(project(source)))
    expect(results).toEqual(await run(Frame.collect(project(local)), Frame.local))
    expect(results).toEqual([
      { rounded: false, exact: true, empty: false, text: false, flag: false },
      { rounded: false, exact: true, empty: false, text: false, flag: true },
      { rounded: false, exact: false, empty: false, text: true, flag: false },
      { rounded: null, exact: null, empty: null, text: null, flag: null },
    ])
    expect(await run(Frame.collect(unmatched(source)))).toEqual([{ id: "nan" }])
    // Predicate pushdown over an empty physical candidate list must not admit the null row.
    for (const candidates of [[], [1]] as const) {
      const ids = (frame: Frame<Row>) => frame.pipe(Rows.where($ => $.text.isIn(candidates).eq(false)), Columns.select($ => ({ id: $.id })))
      const expected = [{ id: "rounded" }, { id: "zero" }, { id: "nan" }]
      expect(await run(Frame.collect(ids(source)))).toEqual(expected)
      expect(await run(Frame.collect(ids(local)), Frame.local)).toEqual(expected)
    }
  })
})

test("membership, filling, counting and writing preserve exact physical Int64 and UInt64", () => {
  type Row = { id: string; s: bigint | number | string | null; u: bigint | null }
  const high = 9007199254740992n, min = -(1n << 63n), max = (1n << 64n) - 1n
  const rows = [
    { id: "low", s: high, u: high }, { id: "high", s: high + 1n, u: high + 1n },
    { id: "bounds", s: min, u: max }, { id: "small", s: 1n, u: 0n }, { id: "null", s: null, u: null },
  ]
  const data = pl.DataFrame(rows.map(({ id, s, u }) => ({ id, s: s?.toString() ?? null, u: u?.toString() ?? null })))
    .lazy().withColumns(pl.col("s").cast(pl.Int64), pl.col("u").cast(pl.UInt64)).collectSync()
  return withParquet<Row>(data, { id: true, s: true, u: true }, async (source, dir) => {
    const membership = (frame: Frame<Row>) => frame.pipe(Columns.select($ => ({
      id: $.id, signed: $.s.isIn([high + 1n, min, 1, "1", -min]), unsigned: $.u.isIn([high + 1n, max, max + 1n, -1n]),
    })))
    const reference = Frame.fromRows<Row>(rows)
    expect(await run(Frame.collect(membership(source)))).toEqual(await run(Frame.collect(membership(reference)), Frame.local))
    const report = (frame: Frame<Row>) => frame.pipe(
      Rows.where($ => $.s.isIn([high + 1n, min]).or($.u.isNull())),
      Columns.derive($ => ({ s: $.s.fillNull(high + 1n), u: $.u.fillNull(1n) })),
    )
    const target = join(dir, "wide.parquet")
    await run(Frame.write(report(source), Sink.file("parquet", target)))
    const saved = pl.scanParquet(target)
    const schema = (await saved.limit(0).collect()).schema
    expect([schema.s!.variant, schema.u!.variant]).toEqual(["Int64", "UInt64"])
    const expected = (await run(Frame.collect(report(reference)), Frame.local))
      .map(({ id, s, u }) => ({ id, s: String(s), u: String(u) }))
    expect((await saved.select([pl.col("id"), pl.col("s").cast(pl.String), pl.col("u").cast(pl.String)]).collect()).toRecords())
      .toEqual(expected)
    expect(await run(Frame.collect(source.pipe(Frame.summarize($ => ({
      signed: Agg.nUnique($.s), unsigned: Agg.nUnique($.u, { includeNull: true }),
    })))))).toEqual([{ signed: 4, unsigned: 5 }])
    const unsigned = source.pipe(
      Rows.where($ => $.u.isNull()),
      Columns.select($ => ({ fallback: $.u.fillNull(max), literal: Expr.literal(null).fillNull(max) })),
    )
    expect(await run(Frame.collect(unsigned))).toEqual([{ fallback: max, literal: max }])
    for (const query of [
      source.pipe(Columns.select($ => ({ v: $.s.fillNull($.u) }))),
      source.pipe(Columns.select($ => ({ v: $.s.fillNull(-min) }))),
      source.pipe(Columns.select($ => ({ v: $.u.fillNull(-1n) }))),
    ]) expect(await run(Effect.flip(Frame.collect(query)))).toMatchObject({ _tag: "UnsupportedOperation" })
  })
})

test("fillNull widens numbers without rounding and leaves present falsy values untouched", () => {
  type Row = { id: string; n: number | null; text: string | null; flag: boolean | null }
  const data = pl.DataFrame([
    pl.Series("id", ["value", "zero", "null"], pl.String),
    pl.Series("n", [0.1, 0, null], pl.Float32),
    pl.Series("text", [null, "", "x"], pl.String),
    pl.Series("flag", [null, false, true], pl.Bool),
  ])
  const project = (frame: Frame<Row>) => frame.pipe(Columns.select($ => ({
    n: $.n.fillNull(0.1), text: $.text.fillNull("other"), flag: Expr.literal(null).fillNull($.flag),
    constant: Expr.literal(null).fillNull(2),
  })))
  return withParquet<Row>(data, { id: true, n: true, text: true, flag: true }, async source => {
    expect(await run(Frame.collect(project(source)))).toEqual([
      { n: Math.fround(0.1), text: "other", flag: null, constant: 2 },
      { n: 0, text: "", flag: false, constant: 2 },
      { n: 0.1, text: "x", flag: true, constant: 2 },
    ])
    expect(await run(Frame.collect(project(source.pipe(Rows.where($ => $.id.eq("missing"))))))).toEqual([])
  })
})

test("nUnique counts native NaN, infinities and null separately and constants only over real rows", () => {
  type Row = { key: string; n: number | null }
  const data = pl.DataFrame([
    pl.Series("key", ["a", "a", "a", "a", "a", "a", "a", "b"], pl.String),
    pl.Series("n", [NaN, NaN, -0, 0, null, Infinity, -Infinity, null], pl.Float64),
  ])
  const counts = ($: { readonly n: Expr<number | null> }) => ({
    known: Agg.nUnique($.n), all: Agg.nUnique($.n, { includeNull: true }), filled: Agg.nUnique($.n.fillNull(0)),
    constant: Agg.nUnique(Expr.literal(1n << 75n)),
    computedNull: Agg.nUnique(Expr.ratio(Expr.literal(1), 0), { includeNull: true }),
    computedKnown: Agg.nUnique(Expr.ratio(Expr.literal(1), 0)),
    isFour: Agg.nUnique($.n).isIn([4]),
  })
  const summarize = Frame.summarize<Row, ReturnType<typeof counts>>(counts)
  const grouped = (frame: Frame<Row>) => frame.pipe(Frame.groupBy($ => ({ key: $.key })), summarize, Rows.orderBy($ => [$.key.asc()]))
  return withParquet<Row>(data, { key: true, n: true }, async source => {
    const local = Frame.fromRows(data.toRecords() as Row[])
    const expected = [
      { key: "a", known: 4, all: 5, filled: 4, constant: 1, computedNull: 1, computedKnown: 0, isFour: true },
      { key: "b", known: 0, all: 1, filled: 1, constant: 1, computedNull: 1, computedKnown: 0, isFour: false },
    ]
    expect(await run(Frame.collect(grouped(source)))).toEqual(expected)
    expect(await run(Frame.collect(grouped(local)), Frame.local)).toEqual(expected)
    const empty = source.pipe(Rows.where($ => $.key.eq("none")))
    expect(await run(Frame.collect(empty.pipe(summarize)))).toEqual([
      { known: 0, all: 0, filled: 0, constant: 0, computedNull: 0, computedKnown: 0, isFour: false },
    ])
    expect(await run(Frame.collect(grouped(empty)))).toEqual([])
  })
})

test("physical Null columns keep row cardinality for membership and contribute only an included null", () => {
  type Row = { id: string; n: null }
  const data = pl.DataFrame({ id: ["a", "b"] }).lazy().withColumns(pl.lit(null).alias("n")).collectSync()
  return withParquet<Row>(data, { id: true, n: true }, async source => {
    const members = source.pipe(Columns.select($ => ({ matched: $.n.isIn([]) })))
    expect(await run(Frame.collect(members))).toEqual([{ matched: null }, { matched: null }])
    const summarized = source.pipe(Frame.summarize($ => ({
      known: Agg.nUnique($.n), all: Agg.nUnique($.n, { includeNull: true }),
    })))
    expect(await run(Frame.collect(summarized))).toEqual([{ known: 0, all: 1 }])
  })
})

test("new nodes validate malformed plans before opening a file and reject lossy physical fills", async () => {
  const absent = Polars.scanParquet<{ n: number | null }>("not-opened-by-frame-check.parquet", { n: true })
  const foreign = rowExpressionScope<{ n: number }>().fields.n
  const plans = [
    absent.pipe(Rows.where($ => $.n.isIn([Infinity]))),
    absent.pipe(Rows.where($ => $.n.isIn([null as never]))),
    absent.pipe(Rows.where(() => foreign.isIn([]))),
    absent.pipe(Columns.select($ => ({ n: $.n.fillNull(foreign) }))),
    absent.pipe(Frame.summarize($ => ({ n: Agg.nUnique($.n, { includeNull: null as never }) }))),
  ]
  for (const plan of plans) {
    expect(await run(Effect.flip(Frame.check(plan)))).toMatchObject({ _tag: "InvalidPlan" })
  }
  await withParquet<{ n: number | string | null }>(pl.DataFrame({ n: [null, 3] }), { n: true }, async source => {
    const query = source.pipe(Columns.select($ => ({ n: $.n.fillNull("missing") })))
    expect(await run(Effect.flip(Frame.preview(query, { rows: 0 })))).toMatchObject({ _tag: "UnsupportedOperation" })
  })
})
