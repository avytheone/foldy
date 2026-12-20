import { mkdtemp, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { Frame, Num, Text, Time } from "@foldy/frame"
import { Parquet } from "@foldy/io"
import { Polars } from "@foldy/polars"
import { Effect } from "effect"
import pl from "nodejs-polars"
import { expect, test } from "vitest"

const run = <A, E>(effect: Effect.Effect<A, E, Frame.Executor>, layer = Polars.layerReadOnly) =>
  Effect.runPromise(effect.pipe(Effect.provide(layer)))

async function parquet(data: pl.DataFrame, check: (path: string) => Promise<void>) {
  const dir = await mkdtemp(join(tmpdir(), "foldy-prepare-"))
  try {
    const path = join(dir, "source.parquet")
    data.writeParquet(path)
    await check(path)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
}

test("native trimming, Unicode case and absolute values agree for tested rows and groups", async () => {
  type Row = { text: string | null; n: number | null }
  const data = pl.DataFrame([
    pl.Series("text", ["\uFEFF ßİK ΣΟΣ\u00a0", "\t\u2009мЯу\n ", " ", "\u0085", "\u200b", "ﬀ", null], pl.String),
    pl.Series("n", [-2147483648, -5, 0, 3, 10, 23, null], pl.Int32),
  ])
  const project = (input: Frame<Row>) => input.pipe(Frame.select($ => ({
    original: $.text, label: Text.upper(Text.trim($.text)), lower: Text.lower($.text), n: Num.abs($.n),
  })))
  const group = (input: Frame<Row>) => input.pipe(Frame.summarize($ => ({
    n: Num.abs(Frame.min($.n)), text: Text.trim(Frame.max($.text)),
  })))
  await parquet(data, async path => {
    const local = Frame.fromRows(data.toRecords() as Row[])
    const source = Parquet.scan<Row>(path, { text: true, n: true })
    for (const plan of [project, group]) {
      expect(await run(Frame.collect(plan(source)))).toEqual(await run(Frame.collect(plan(local)), Frame.local))
    }
  })
})

test("native soft parsing validates the entire input, including offset, leap years and milliseconds", async () => {
  type Row = { at: string | null; date: string | null }
  const data = pl.DataFrame({
    at: [
      "2026-03-01T20:59:00Z", "2026-03-01T21:00:00Z", "2026-02-30T12:00:00Z", null,
      "2026-03-02T03:00:00+03:00", "1969-12-31T23:59:59.999Z", "2024-02-29T05:30:00.1-05:30",
      "2024-02-29T05:30:00.12-05:30", "2024-02-29T05:30:00.1234Z", "2024-02-29T05:30:00",
      "2024-02-29T24:00:00Z", " 2024-02-29T00:00:00Z", "2024-02-29T05:30:00Z\n", "0000-01-01T00:00:00Z",
      "1900-02-29T12:00:00Z", "2100-02-29T05:30:00+02:00", "2000-02-29T23:59:59.999-12:00",
    ],
    date: [
      "2024-02-29", "2026-02-29", "1900-02-29", null, "2000-02-29", "2026-1-2", "0001-01-01",
      "0099-02-28", "0000-01-01", " 1999-12-31", "2024-09-10\n", "2026-03-01T12:00:00Z", "bad", "",
      "2100-02-29", "漢字🎵", "2024-02-30",
    ],
  })
  const plan = (input: Frame<Row>) => input.pipe(
    Frame.select($ => ({
      date: Time.parseDate($.date, { onInvalid: "null" }),
      instant: Time.parseInstant($.at, { onInvalid: "null" }),
    })),
    Frame.derive($ => ({ day: Time.localDate($.instant, { timeZone: "Europe/Moscow" }) })),
  )
  await parquet(data, async path => {
    const source = Parquet.scan<Row>(path, { at: true, date: true })
    const local = Frame.fromRows(data.toRecords() as Row[])
    expect(await run(Frame.collect(plan(source)))).toEqual(await run(Frame.collect(plan(local)), Frame.local))
    expect(await run(Frame.collect(plan(source.pipe(Frame.limit(0)))))).toEqual([])
  })
})

test("checks capabilities, scope and zones without scanning the file", async () => {
  const source = Parquet.scan<{ at: string }>("does-not-exist.parquet", { at: true })
  const soft = source.pipe(Frame.derive($ => ({ ms: Time.parseInstant($.at, { onInvalid: "null" }) })))
  await run(Frame.check(soft.pipe(Frame.derive($ => ({ day: Time.localDate($.ms, { timeZone: "UTC" }) })))))
  let foreign!: Frame.Expr<string>
  Frame.select(source, $ => ({ value: foreign = $.at }))
  for (const query of [
    soft.pipe(Frame.select($ => ({ day: Time.localDate($.ms, { timeZone: "Unknown/Zone" }) }))),
    soft.pipe(Frame.select(() => ({ value: Text.trim(foreign) }))),
    soft.pipe(Frame.select(() => ({ value: Time.parseInstant(foreign) }))),
  ]) expect(await run(Effect.flip(Frame.check(query)))).toBeInstanceOf(Frame.InvalidPlan)
  for (const query of [
    source.pipe(Frame.select($ => ({ parsed: Time.parseInstant($.at) }))),
    source.pipe(Frame.select($ => ({ day: Time.parseDate($.at) }))),
    soft.pipe(Frame.summarize($ => ({ day: Time.localDate(Frame.min($.ms), { timeZone: "UTC" }) }))),
  ]) {
    expect(await run(Effect.flip(Frame.check(query)))).toBeInstanceOf(Frame.UnsupportedOperation)
    expect(await run(Effect.flip(Frame.collect(query)))).toBeInstanceOf(Frame.UnsupportedOperation)
  }
})

test("parses grouped timestamps natively and resolves local days in the following projection", async () => {
  type Row = { site: string; at: string | null; date: string | null }
  const rows: Row[] = [
    { site: "a", at: "2026-03-01T21:00:00Z", date: "2024-02-29" },
    { site: "a", at: "2026-03-01T20:59:00Z", date: null },
    { site: "b", at: "bad", date: "2026-02-30" },
    { site: "c", at: null, date: null },
  ]
  const plan = (source: Frame<Row>) => source.pipe(
    Frame.groupBy($ => ({ site: Text.upper($.site) })),
    Frame.summarize($ => ({
      first: Time.parseInstant(Frame.min($.at), { onInvalid: "null" }),
      date: Time.parseDate(Frame.max($.date), { onInvalid: "null" }),
    })),
    Frame.derive($ => ({ day: Time.localDate($.first, { timeZone: "Europe/Moscow" }) })),
    Frame.orderBy($ => [$.site.asc()]),
  )
  await parquet(pl.DataFrame(rows), async path => {
    const source = Parquet.scan<Row>(path, { site: true, at: true, date: true })
    const local = plan(Frame.fromRows(rows))
    expect(await run(Frame.collect(plan(source)))).toEqual(await run(Frame.collect(local), Frame.local))
  })
})

test("a missing or unselected timestamp does not trigger validation in another branch", async () => {
  type Row = { use: boolean; at: Time.Instant | null }
  const data = pl.DataFrame([
    pl.Series("use", [true, true, false, false, false, false, false], pl.Bool),
    pl.Series("at", [null, 0, 1.5, Infinity, NaN, 1e30, 8_640_000_000_000_000], pl.Float64),
  ])
  await parquet(data, async path => {
    const source = Parquet.scan<Row>(path, { use: true, at: true })
    const plan = (input: Frame<Row>) => input.pipe(Frame.select($ => ({
      date: Frame.ifElse($.use, Time.localDate($.at, { timeZone: "UTC" }), null),
    })))
    const local = plan(Frame.fromRows(data.toRecords() as Row[]))
    expect(await run(Frame.collect(plan(source)))).toEqual(await run(Frame.collect(local), Frame.local))
  })
})

test("validates physical instants before a native cast can truncate or erase them", async () => {
  const max = 8_640_000_000_000_000
  const data = pl.DataFrame([pl.Series("ms", [null, 1.5, Infinity, NaN, 1e30, max + 1, max, -max], pl.Float64)])
  await parquet(data, async path => {
    const input = Parquet.scan<{ ms: Time.Instant | null }>(path, { ms: true })
    const day = Frame.select(($: Frame.Fields<Frame.Row<typeof input>>) => ({ day: Time.localDate($.ms, { timeZone: "UTC" }) }))
    expect(await run(Frame.collect(input.pipe(Frame.limit(1), day)))).toEqual([{ day: null }])
    for (const index of [1, 2, 3, 4, 5]) {
      expect(await run(Effect.flip(Frame.collect(input.pipe(Frame.slice(index, index + 1), day)))))
        .toMatchObject({ _tag: "DataViolation", rule: "invalid-instant" })
    }
    for (const index of [6, 7]) {
      expect(await run(Effect.flip(Frame.collect(input.pipe(Frame.slice(index, index + 1), day)))))
        .toMatchObject({ _tag: "DataViolation", rule: "local-date-range" })
    }
  })
})

test("rejects a lossy numeric conversion and out-of-range calendar days", async () => {
  const data = pl.DataFrame({ n: ["9007199254740993"], at: ["9999-12-31T23:59:59-01:00"] })
    .withColumns(pl.col("n").cast(pl.Int64))
  await parquet(data, async path => {
    const source = Parquet.scan<{ at: string; n: number }>(path, { at: true, n: true })
    const rounded = source.pipe(Frame.select($ => ({ n: Num.abs($.n) })))
    expect(await run(Effect.flip(Frame.collect(rounded)))).toBeInstanceOf(Frame.UnsupportedOperation)
    const invalid = source.pipe(Frame.select($ => ({
      day: Time.localDate(Time.parseInstant($.at, { onInvalid: "null" }), { timeZone: "UTC" }),
    })))
    expect(await run(Effect.flip(Frame.collect(invalid)))).toMatchObject({ _tag: "DataViolation", rule: "local-date-range" })
  })
})
