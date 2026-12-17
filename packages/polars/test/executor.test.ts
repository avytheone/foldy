import { mkdtemp, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { Effect, Stream } from "effect"
import { Frame } from "@foldy/frame"
import { histogram } from "@foldy/frame/adapter"
import { Polars } from "@foldy/polars"
import pl from "nodejs-polars"
import { expect, test } from "vitest"

const scan = (path: string) => Polars.scanParquet<{ id: string; n: number | null }>(path, { id: true, n: true })
const run = <A, E>(effect: Effect.Effect<A, E, Frame.Executor>) =>
  Effect.runPromise(effect.pipe(Effect.provide(Polars.layer)))

test("checking skips file access and unsupported queries skip reading", async () => {
  const dir = await mkdtemp(join(tmpdir(), "polars-missing-"))
  try {
    const source = scan(join(dir, "missing.parquet"))
    await run(Frame.check(source))
    await run(Frame.check(source.pipe(Frame.summarize($ => ({
      count: Frame.count(),
      measured: Frame.countWhere($.n.isNotNull()), share: Frame.share($.n.gt(0)), min: Frame.min($.n), max: Frame.max($.n)
    })))))
    expect(Frame.explain(source).nodes[0]?.fields).toEqual(["id", "n"])
    expect(await run(Effect.flip(Frame.collect(source)))).toMatchObject({ _tag: "ExecutionFailed" })
    const exact = source.pipe(Frame.withArithmetic({ mode: "exact-rational", inputs: "binary64-exact" }))
    for (const effect of [Frame.check(exact), Effect.asVoid(Frame.collect(exact))]) {
      expect(await run(Effect.flip(effect))).toMatchObject({ _tag: "UnsupportedOperation", operation: "frame.exact-rational" })
    }
    const distribution = source.pipe(Frame.summarize($ => ({
      counts: histogram($.n, { breaks: [0, 5], closed: "left", tails: "keep" }),
    })))
    for (const effect of [Frame.check(distribution), Effect.asVoid(Frame.collect(distribution))]) {
      expect(await run(Effect.flip(effect))).toMatchObject({ _tag: "UnsupportedOperation", operation: "agg.histogram" })
    }
    expect(await run(Effect.flip(Frame.collect(source.pipe(Frame.limit(-1)))))).toMatchObject({ _tag: "InvalidPlan" })
    expect(await run(Effect.flip(Stream.runCollect(Frame.stream(source))))).toMatchObject({ _tag: "UnsupportedOperation" })
    expect(await run(Effect.flip(Effect.scoped(Frame.materialize(source))))).toMatchObject({ _tag: "UnsupportedOperation" })
    expect(await run(Effect.flip(Frame.quantile(Frame.series(source, $ => $.n), 0.5, { method: "linear", empty: "null" })))).toMatchObject({ _tag: "UnsupportedOperation" })
    expect(await Effect.runPromise(Effect.flip(Frame.check(source)).pipe(Effect.provide(Frame.local)))).toMatchObject({ _tag: "UnsupportedOperation" })
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test("projects only requested columns and distinguishes preview from maxRows at the boundary", async () => {
  const dir = await mkdtemp(join(tmpdir(), "polars-output-"))
  try {
    const path = join(dir, "source.parquet")
    pl.DataFrame([{ id: "b", n: null, extra: true }, { id: "a", n: 4, extra: false }]).writeParquet(path)
    const sorted = scan(path).pipe(Frame.orderBy($ => [$.n.desc()]))
    expect(await run(Frame.collect(sorted, { maxRows: 2 }))).toEqual([{ id: "a", n: 4 }, { id: "b", n: null }])
    expect(await run(Frame.preview(sorted.pipe(Frame.select($ => ({ key: $.id }))), { rows: 1 }))).toEqual([{ key: "a" }])
    expect(await run(Frame.preview(sorted, { rows: 0 }))).toEqual([])
    for (const maxRows of [0, 1]) expect(await run(Effect.flip(Frame.collect(sorted, { maxRows })))).toMatchObject({ _tag: "OutputLimitExceeded", maxRows })
    expect(await run(Effect.flip(Frame.preview(sorted, { rows: -1 })))).toMatchObject({ _tag: "InvalidPlan" })
    const constants = Frame.select(() => ({ value: Frame.literal(3) }))
    expect(await run(Frame.collect(sorted.pipe(constants)))).toEqual([{ value: 3 }, { value: 3 }])
    expect(await run(Frame.collect(sorted.pipe(Frame.limit(0), constants)))).toEqual([])
    expect(await run(Frame.collect(sorted.pipe(Frame.limit(1))))).toEqual([{ id: "a", n: 4 }])
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test("requireValues filters nulls across columns before summarizing and preserves fields and order", async () => {
  const rows = [
    { id: "a", n: null, label: "first" },
    { id: "b", n: 0, label: "second" },
    { id: "c", n: 4, label: null },
    { id: "d", n: 8, label: "last" },
  ]
  const dir = await mkdtemp(join(tmpdir(), "polars-required-"))
  try {
    const path = join(dir, "source.parquet")
    pl.DataFrame(rows).writeParquet(path)
    const report = <E, R>(input: Frame<{ id: string; n: number | null; label: string | null }, E, R>) =>
      input.pipe(Frame.requireValues("n", "label"))
    const source = report(Polars.scanParquet<{ id: string; n: number | null; label: string | null }>(path, { id: true, n: true, label: true }))
    const expected = await Effect.runPromise(Frame.collect(report(Frame.fromRows(rows))).pipe(Effect.provide(Frame.local)))
    expect(expected).toEqual([{ id: "b", n: 0, label: "second" }, { id: "d", n: 8, label: "last" }])
    await run(Frame.check(source))
    expect(await run(Frame.collect(source))).toEqual(expected)
    expect(await run(Frame.preview(source, { rows: 1 }))).toEqual(expected.slice(0, 1))
    expect(await run(Frame.collect(source.pipe(Frame.groupBy($ => ({ id: $.id })), Frame.summarize($ => ({ avg: Frame.mean($.n) })), Frame.orderBy($ => [$.id.asc()]))))).toEqual([
      { id: "b", avg: 0 }, { id: "d", avg: 8 },
    ])
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test("requireValues validates names without reading Parquet", async () => {
  const source = scan("/missing/required.parquet")
  await run(Frame.check(source.pipe(Frame.requireValues("n"))))
  // Bypass the type checker to exercise an invalid dynamic JavaScript plan.
  const selected = source.pipe(Frame.select($ => ({ id: $.id }))) as unknown as Frame<{ id: string; n: number | null }>
  const unknown = selected.pipe(Frame.requireValues("n"))
  for (const effect of [Frame.check(unknown), Effect.asVoid(Frame.collect(unknown))]) {
    expect(await run(Effect.flip(effect))).toMatchObject({ _tag: "InvalidPlan" })
  }
})

test("derive evaluates original fields, replaces names and preserves empty output", async () => {
  const rows = [
    { id: "a", n: 0 as number | null, m: 2 },
    { id: "b", n: null, m: 4 },
    { id: "c", n: 6, m: 3 },
  ]
  const dir = await mkdtemp(join(tmpdir(), "polars-derived-"))
  try {
    const path = join(dir, "source.parquet")
    pl.DataFrame(rows).writeParquet(path)
    const report = <E, R>(input: Frame<(typeof rows)[number], E, R>) => input.pipe(
      Frame.derive($ => ({
        n: $.n.add($.m), old: $.n,
        difference: $.n.sub($.m), product: $.n.mul($.m), half: $.n.div(2),
        label: Frame.ifElse($.n.isNull(), "missing", "known"),
      })),
      Frame.select($ => ({
        id: $.id, n: $.n, old: $.old, difference: $.difference,
        product: $.product, half: $.half, label: $.label
      })),
    )
    const source = Polars.scanParquet<(typeof rows)[number]>(path, { id: true, n: true, m: true })
    const expected = await Effect.runPromise(Frame.collect(report(Frame.fromRows(rows))).pipe(Effect.provide(Frame.local)))
    await run(Frame.check(report(source)))
    expect(await run(Frame.collect(report(source)))).toEqual(expected)
    expect(await run(Frame.preview(report(source), { rows: 1 }))).toEqual(expected.slice(0, 1))
    const output = join(dir, "derived.parquet")
    await run(Frame.write(report(source), Frame.fileTarget("parquet", output)))
    expect(await run(Frame.collect(Polars.scanParquet<(typeof expected)[number]>(output,
      { id: true, n: true, old: true, difference: true, product: true, half: true, label: true })))).toEqual(expected)
    expect(expected).toEqual([
      { id: "a", n: 2, old: 0, difference: -2, product: 0, half: 0, label: "known" },
      { id: "b", n: null, old: null, difference: null, product: null, half: null, label: "missing" },
      { id: "c", n: 9, old: 6, difference: 3, product: 18, half: 3, label: "known" },
    ])
    expect(await run(Frame.collect(report(source.pipe(Frame.limit(0)))))).toEqual([])
    expect(await run(Frame.collect(source.pipe(Frame.derive(() => ({})))))).toEqual(rows)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test("ifElse treats null conditions as false and accepts computed arithmetic", async () => {
  const rows = [{ id: "a", n: 2 as number | null }, { id: "b", n: null }, { id: "c", n: 0 }]
  const dir = await mkdtemp(join(tmpdir(), "polars-conditional-"))
  try {
    const path = join(dir, "source.parquet")
    pl.DataFrame(rows).writeParquet(path)
    const report = <E, R>(input: Frame<(typeof rows)[number], E, R>) => input.pipe(
      Frame.select($ => ({ id: $.id, selected: Frame.ifElse($.n.gt(0), $.n.mul(2), -1) })),
      Frame.where($ => $.selected.gt(0)),
    )
    const source = Polars.scanParquet<(typeof rows)[number]>(path, { id: true, n: true })
    const expected = await Effect.runPromise(Frame.collect(report(Frame.fromRows(rows))).pipe(Effect.provide(Frame.local)))
    expect(await run(Frame.collect(report(source)))).toEqual(expected)
    expect(expected).toEqual([{ id: "a", selected: 4 }])
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test("ifElse rejects incompatible field and string types and explicit asString preserves values", async () => {
  const rows = [{ id: "a", n: 2 as number | null }, { id: "b", n: null }, { id: "c", n: 2.5 }]
  const dir = await mkdtemp(join(tmpdir(), "polars-cast-"))
  try {
    const path = join(dir, "source.parquet")
    pl.DataFrame(rows).writeParquet(path)
    const source = Polars.scanParquet<(typeof rows)[number]>(path, { id: true, n: true })
    const mixed = source.pipe(Frame.select($ => ({ value: Frame.ifElse($.n.isNotNull(), $.n, "no") })))
    await run(Frame.check(mixed)) // checking skips Parquet access and has no physical type information
    for (const effect of [Frame.collect(mixed), Frame.preview(mixed, { rows: 0 })]) {
      expect(await run(Effect.flip(effect))).toMatchObject({ _tag: "UnsupportedOperation", operation: "ifElse between different scalar types" })
    }
    expect(await run(Effect.flip(Frame.write(mixed, Frame.fileTarget("parquet", join(dir, "bad.parquet"))))))
      .toMatchObject({ _tag: "UnsupportedOperation" })
    const report = <E, R>(input: Frame<(typeof rows)[number], E, R>) => input.pipe(
      Frame.select($ => ({ value: Frame.ifElse($.n.isNotNull(), $.n.asString(), "no") })),
    )
    const expected = await Effect.runPromise(Frame.collect(report(Frame.fromRows(rows))).pipe(Effect.provide(Frame.local)))
    expect(expected).toEqual([{ value: "2" }, { value: "no" }, { value: "2.5" }])
    expect(await run(Frame.collect(report(source)))).toEqual(expected)
    expect(await run(Frame.collect(source.pipe(Frame.select($ => ({ value: Frame.literal(2).asString() }))))))
      .toEqual(rows.map(() => ({ value: "2" })))
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test("rejects division by variable or zero denominators without silently returning Infinity", async () => {
  const source = scan("/missing/division.parquet")
  const cases = [source.pipe(Frame.select($ => ({ value: $.n.div(0) }))),
  source.pipe(Frame.select($ => ({ value: $.n.div($.n) })))]
  for (const input of cases) {
    for (const effect of [Frame.check(input), Effect.asVoid(Frame.collect(input))]) {
      expect(await run(Effect.flip(effect))).toMatchObject({ _tag: "UnsupportedOperation" })
    }
  }
})

test("distinguishes zero, missing values and the mean of an empty group on arrays and Parquet", async () => {
  const rows = [{ id: "a", n: null }, { id: "b", n: 4 }, { id: "b", n: null }, { id: "b", n: 0 }]
  const report = <E, R>(input: Frame<(typeof rows)[number], E, R>) => input.pipe(
    Frame.groupBy($ => ({ id: $.id })),
    Frame.summarize($ => ({ avg: Frame.mean($.n) })),
    Frame.orderBy($ => [$.id.asc()]),
  )
  const expected = await Effect.runPromise(Frame.collect(report(Frame.fromRows(rows))).pipe(Effect.provide(Frame.local)))
  expect(expected).toEqual([{ id: "a", avg: null }, { id: "b", avg: 2 }])
  const dir = await mkdtemp(join(tmpdir(), "polars-mean-"))
  try {
    const path = join(dir, "source.parquet")
    pl.DataFrame(rows).writeParquet(path)
    expect(await run(Frame.collect(report(scan(path))))).toEqual(expected)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test("counts, shares and extrema match Frame.local for groups and empty input", async () => {
  const rows = [
    { id: "A", measured: true as boolean | null, n: 0 as number | null, label: "Ash" as string | null },
    { id: "A", measured: false, n: 5, label: "Elm" },
    { id: "A", measured: null, n: null, label: null },
    { id: "B", measured: null, n: null, label: null },
  ]
  const dir = await mkdtemp(join(tmpdir(), "polars-aggregates-"))
  try {
    const path = join(dir, "source.parquet")
    pl.DataFrame(rows).writeParquet(path)
    const source = Polars.scanParquet<(typeof rows)[number]>(path,
      { id: true, measured: true, n: true, label: true })
    const summary = Frame.summarize<(typeof rows)[number], {
      count: ReturnType<typeof Frame.count>; yes: ReturnType<typeof Frame.countWhere>;
      share: ReturnType<typeof Frame.share>; low: ReturnType<typeof Frame.min>;
      high: ReturnType<typeof Frame.max>; first: ReturnType<typeof Frame.min>;
      last: ReturnType<typeof Frame.max>;
    }>($ => ({
      count: Frame.count(), yes: Frame.countWhere($.measured), share: Frame.share($.measured),
      low: Frame.min($.n), high: Frame.max($.n), first: Frame.min($.label), last: Frame.max($.label),
    }))
    const grouped = <E, R>(input: Frame<(typeof rows)[number], E, R>) => input.pipe(
      Frame.groupBy($ => ({ id: $.id })), summary, Frame.orderBy($ => [$.id.asc()]),
    )
    const local = (input: Frame<object>) => Effect.runPromise(Frame.collect(input).pipe(Effect.provide(Frame.local)))
    expect(await run(Frame.collect(grouped(source)))).toEqual(await local(grouped(Frame.fromRows(rows))))
    const conditional = Frame.summarize<(typeof rows)[number], {
      matched: ReturnType<typeof Frame.countWhere>;
      share: ReturnType<typeof Frame.share>
    }>($ => ({
      matched: Frame.countWhere($.n.gt(0).and($.measured.isNotNull())),
      share: Frame.share($.n.gt(0)),
    }))
    expect(await run(Frame.collect(source.pipe(conditional)))).toEqual(await local(Frame.fromRows(rows).pipe(conditional)))
    expect(await run(Frame.collect(grouped(source)))).toEqual([
      { id: "A", count: 3, yes: 1, share: 0.5, low: 0, high: 5, first: "Ash", last: "Elm" },
      { id: "B", count: 1, yes: 0, share: null, low: null, high: null, first: null, last: null },
    ])
    for (const [polars, reference] of [
      [source, Frame.fromRows(rows)],
      [source.pipe(Frame.where($ => $.id.eq("none"))), Frame.fromRows(rows).pipe(Frame.where($ => $.id.eq("none")))],
    ] as const) {
      expect(await run(Frame.collect(polars.pipe(summary)))).toEqual(await local(reference.pipe(summary)))
    }
    expect(await run(Frame.collect(source.pipe(Frame.where($ => $.id.eq("none")), summary)))).toEqual([
      { count: 0, yes: 0, share: null, low: null, high: null, first: null, last: null },
    ])
    expect(await run(Frame.collect(source.pipe(Frame.where($ => $.id.eq("none")), Frame.groupBy($ => ({ id: $.id })), summary)))).toEqual([])
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test("countWhere and share distinguish false, null and constant conditions", async () => {
  const rows = [{ id: "a", n: 3 }, { id: "b", n: 4 }]
  const dir = await mkdtemp(join(tmpdir(), "polars-count-"))
  try {
    const path = join(dir, "source.parquet")
    pl.DataFrame(rows).writeParquet(path)
    const source = Polars.scanParquet<(typeof rows)[number]>(path, { id: true, n: true })
    const report = Frame.summarize<(typeof rows)[number], {
      count: ReturnType<typeof Frame.count>; all: ReturnType<typeof Frame.countWhere>;
      none: ReturnType<typeof Frame.countWhere>; missing: ReturnType<typeof Frame.share>;
      every: ReturnType<typeof Frame.share>; first: ReturnType<typeof Frame.min>;
    }>(() => ({
      count: Frame.count(), all: Frame.countWhere(Frame.literal(true)),
      none: Frame.countWhere(Frame.literal(false)), missing: Frame.share(Frame.literal(null)),
      every: Frame.share(Frame.literal(true)), first: Frame.min(Frame.literal(9))
    }))
    for (const input of [source, source.pipe(Frame.limit(0))]) {
      expect(await run(Frame.collect(input.pipe(report)))).toEqual(input === source
        ? [{ count: 2, all: 2, none: 0, missing: null, every: 1, first: 9 }]
        : [{ count: 0, all: 0, none: 0, missing: null, every: null, first: null }])
    }
    expect(await run(Frame.collect(source.pipe(Frame.groupBy($ => ({ id: $.id })), report, Frame.orderBy($ => [$.id.asc()]))))).toEqual([
      { id: "a", count: 1, all: 1, none: 0, missing: null, every: 1, first: 9 },
      { id: "b", count: 1, all: 1, none: 0, missing: null, every: 1, first: 9 },
    ])
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test("NaN in min or max yields DataViolation before output or writing", async () => {
  const dir = await mkdtemp(join(tmpdir(), "polars-nan-"))
  try {
    const path = join(dir, "source.parquet")
    pl.DataFrame({ id: ["ok", "bad"], n: [1, NaN] }).writeParquet(path)
    const source = scan(path)
    for (const aggregate of [Frame.min, Frame.max]) {
      const report = source.pipe(Frame.summarize($ => ({ value: aggregate($.n) })))
      await run(Frame.check(report))
      for (const effect of [Frame.collect(report), Frame.preview(report, { rows: 0 })]) {
        expect(await run(Effect.flip(effect))).toMatchObject({ _tag: "DataViolation", rule: "unordered-aggregate-input" })
      }
      expect(await run(Effect.flip(Frame.write(report, Frame.fileTarget("parquet", join(dir, "out.parquet"))))))
        .toMatchObject({ _tag: "DataViolation" })
    }
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test("sum and group expressions match Frame.local for large and small numbers", async () => {
  const max = Number.MAX_VALUE, tiny = Number.MIN_VALUE
  const rows = [
    { id: "A", n: max, flag: true as boolean | null }, { id: "A", n: max, flag: false },
    { id: "A", n: -max, flag: null }, { id: "A", n: null, flag: null },
    { id: "B", n: tiny, flag: true }, { id: "B", n: tiny, flag: null },
    { id: "C", n: null, flag: null },
  ]
  const dir = await mkdtemp(join(tmpdir(), "polars-sum-"))
  try {
    const path = join(dir, "source.parquet")
    pl.DataFrame(rows).writeParquet(path)
    const source = Polars.scanParquet<(typeof rows)[number]>(path, { id: true, n: true, flag: true })
    const summary = Frame.summarize<(typeof rows)[number], {
      total: ReturnType<typeof Frame.sum>;
      share: Frame.Expr<number | null, "group">; double: ReturnType<typeof Frame.count>;
      repeated: ReturnType<typeof Frame.sum>
    }>($ => ({
      total: Frame.sum($.n), share: Frame.ratio(Frame.countWhere($.flag), Frame.count()),
      double: Frame.count().add(Frame.count()), repeated: Frame.sum(Frame.literal(2)),
    }))
    const grouped = <E, R>(input: Frame<(typeof rows)[number], E, R>) => input.pipe(
      Frame.groupBy($ => ({ id: $.id })), summary, Frame.orderBy($ => [$.id.asc()]),
    )
    expect(await run(Frame.collect(grouped(source)))).toEqual(await Effect.runPromise(
      Frame.collect(grouped(Frame.fromRows(rows))).pipe(Effect.provide(Frame.local))))
    expect(await run(Frame.collect(grouped(source)))).toEqual([
      { id: "A", total: max, share: 1 / 4, double: 8, repeated: 8 },
      { id: "B", total: 2 * tiny, share: 1 / 2, double: 4, repeated: 4 },
      { id: "C", total: null, share: 0, double: 2, repeated: 2 },
    ])
    const empty = source.pipe(Frame.where($ => $.id.eq("missing")))
    expect(await run(Frame.collect(empty.pipe(summary)))).toEqual([
      { total: null, share: null, double: 0, repeated: null },
    ])
    expect(await run(Frame.collect(empty.pipe(Frame.groupBy($ => ({ id: $.id })), summary)))).toEqual([])
    await run(Frame.check(grouped(source)))
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test("sum preserves zero and rejects NaN and infinity", async () => {
  const dir = await mkdtemp(join(tmpdir(), "polars-sum-invalid-"))
  try {
    const path = join(dir, "source.parquet")
    pl.DataFrame({ id: ["ok", "bad"], n: [0, Infinity] }).writeParquet(path)
    const source = scan(path)
    const summary = Frame.summarize<{ n: number | null }, { value: ReturnType<typeof Frame.sum> }>($ => ({ value: Frame.sum($.n) }))
    await run(Frame.check(source.pipe(summary)))
    for (const effect of [Frame.collect(source.pipe(summary)), Frame.preview(source.pipe(summary), { rows: 0 })]) {
      expect(await run(Effect.flip(effect))).toMatchObject({ _tag: "DataViolation", rule: "non-finite-aggregate-input" })
    }
    expect(await run(Frame.collect(source.pipe(Frame.where($ => $.id.eq("ok")), summary)))).toEqual([{ value: 0 }])
    const badLiteral = source.pipe(Frame.summarize(() => ({ value: Frame.sum(Frame.literal(Infinity)) })))
    await run(Frame.check(badLiteral))
    expect(await run(Effect.flip(Frame.collect(badLiteral)))).toMatchObject({ _tag: "DataViolation", rule: "non-finite-aggregate-input" })
    expect(await run(Frame.collect(source.pipe(Frame.limit(0), Frame.summarize(() => ({ value: Frame.sum(Frame.literal(Infinity)) })))))).toEqual([{ value: null }])
    expect(await run(Frame.collect(source.pipe(Frame.limit(0), Frame.summarize(() => ({ value: Frame.sum(Frame.literal(null)) })))))).toEqual([{ value: null }])
    const computed = source.pipe(Frame.where($ => $.id.eq("ok")), Frame.summarize($ => ({ value: Frame.sum($.n.add(1)) })))
    expect(await run(Frame.collect(computed))).toEqual([{ value: 1 }])
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test("means of finite values avoid overflow and underflow", async () => {
  const dir = await mkdtemp(join(tmpdir(), "polars-range-"))
  try {
    const path = join(dir, "range.parquet")
    const max = Number.MAX_VALUE
    const rows = [
      { id: "max", n: max }, { id: "max", n: max },
      { id: "min", n: -max }, { id: "min", n: -max },
      { id: "tiny", n: Number.MIN_VALUE }, { id: "tiny", n: Number.MIN_VALUE },
    ]
    pl.DataFrame(rows).writeParquet(path)
    const mean = Frame.summarize<{ n: number | null }, { avg: ReturnType<typeof Frame.mean> }>($ => ({ avg: Frame.mean($.n) }))
    const source = scan(path)
    expect(await run(Frame.collect(source.pipe(Frame.where($ => $.id.eq("max")), mean)))).toEqual([{ avg: max }])
    const grouped = source.pipe(Frame.groupBy($ => ({ id: $.id })), mean, Frame.orderBy($ => [$.id.asc()]))
    expect(await run(Frame.collect(grouped))).toEqual([
      { id: "max", avg: max }, { id: "min", avg: -max }, { id: "tiny", avg: Number.MIN_VALUE },
    ])
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})
