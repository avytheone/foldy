import { mkdtemp, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { setImmediate } from "node:timers/promises"
import { Frame } from "@foldy/frame"
import { Parquet } from "@foldy/io"
import { Polars } from "@foldy/polars"
import { Cause, Effect, Exit } from "effect"
import pl from "nodejs-polars"
import { afterAll, beforeAll, expect, it, vi } from "vitest"

type Row = {
  note: string
  unsigned: bigint
  signed: bigint
  list: bigint[]
  fixed: bigint[]
  nested: { items: bigint[] }
  safe: { Int64: bigint[] }
}
const values = [9007199254740992n, 9007199254740993n]
const columns = { note: true, unsigned: true, signed: true, list: true, fixed: true, nested: true, safe: true } as const
const run = <A, E>(effect: Effect.Effect<A, E, Frame.Executor>) => Effect.runPromise(effect.pipe(Effect.provide(Polars.layer)))
const terminals = {
  collect: <A extends object>(query: Frame<A>) => Frame.collect(query),
  preview: <A extends object>(query: Frame<A>) => Frame.preview(query, { rows: 2 }),
}

let dir: string
let source: Frame<Row>
let signed: Frame<Pick<Row, "signed">>

beforeAll(async () => {
  dir = await mkdtemp(join(tmpdir(), "polars-output-"))
  const path = join(dir, "source.parquet")
  pl.DataFrame({ note: ["one", "two"], unsigned: pl.Series("unsigned", values, pl.UInt64) }).lazy()
    .withColumns(pl.col("unsigned").cast(pl.Int64).alias("signed"))
    .withColumns(
      pl.concatList("signed").alias("list"),
      pl.concatList("signed").cast(pl.FixedSizeList(pl.Int64, 1)).alias("fixed"),
      pl.struct([pl.concatList("signed").alias("items")]).alias("nested"),
      pl.struct([pl.concatList("unsigned").alias("Int64")]).alias("safe"),
    ).collectSync().writeParquet(path)
  source = Parquet.scan<Row>(path, columns)
  signed = Parquet.scan<Pick<Row, "signed">>(path, { signed: true })
})
afterAll(async () => { if (dir !== undefined) await rm(dir, { recursive: true, force: true }) })

const failure = (effect: Effect.Effect<unknown, unknown, Frame.Executor>, column: string) =>
  expect(run(Effect.result(effect))).resolves.toMatchObject({
    _tag: "Failure",
    failure: { _tag: "UnsupportedOperation", operation: `Polars JavaScript output for column ${JSON.stringify(column)} containing signed Int64` },
  })

it.each([
  ["collect", "direct"], ["preview", "direct"], ["collect", "concat"], ["preview", "concat"],
] as const)("%s rejects signed Int64 in a %s query", async (terminal, shape) => {
  await failure(terminals[terminal](shape === "direct" ? signed : Frame.concat(signed)), "signed")
})

it.each(["list", "fixed", "nested"] as const)("rejects signed Int64 inside %s", async column => {
  const projected = source.pipe(Frame.select($ => ({ value: $[column] })))
  await failure(Frame.collect(projected), "value")
})

it("checks the physical type of the leaf after reading a struct field", async () => {
  const items = source.pipe(Frame.select($ => ({ items: $.nested.items })))
  await failure(Frame.collect(items), "items")
  const safe = source.pipe(Frame.select($ => ({ items: $.safe.Int64 })))
  expect(await run(Frame.collect(safe))).toEqual(values.map(value => ({ items: [value] })))
})

it.each(["limit", "preview"] as const)("checks the output schema even with a zero-row %s", async bound => {
  const output = bound === "limit"
    ? Frame.collect(signed.pipe(Frame.limit(0)), { maxRows: 0 })
    : Frame.preview(signed, { rows: 0 })
  await failure(output, "signed")
})

it("observes bounds and preserves UInt64 in a safe final projection", async () => {
  const projected = Frame.concat(source).pipe(Frame.select($ => ({ note: $.note, unsigned: $.unsigned, safe: $.safe })))
  const expected = values.map((unsigned, i) => ({ note: i === 0 ? "one" : "two", unsigned, safe: { Int64: [unsigned] } }))
  expect(await run(Frame.collect(projected, { maxRows: 2 }))).toEqual(expected)
  expect(await run(Frame.preview(projected, { rows: 2 }))).toEqual(expected)
  const scalars = projected.pipe(Frame.select($ => ({ note: $.note, unsigned: $.unsigned })))
  expect(await run(Frame.preview(scalars, { rows: 1 }))).toEqual([{ note: "one", unsigned: values[0] }])
  expect(await run(Frame.collect(projected.pipe(Frame.limit(0)), { maxRows: 0 }))).toEqual([])
  expect(await run(Effect.flip(Frame.collect(projected, { maxRows: 1 })))).toMatchObject({
    _tag: "OutputLimitExceeded", maxRows: 1,
  })
})

it("writes signed Int64 to Parquet natively without rounding", async () => {
  const dest = join(dir, "signed.parquet")
  await run(Frame.write(Frame.concat(signed), Parquet.target(dest)))
  const saved = pl.scanParquet(dest)
  expect((await saved.limit(0).collect()).schema.signed.variant).toBe("Int64")
  expect((await saved.select(pl.col("signed").cast(pl.Utf8)).collect()).toRecords())
    .toEqual(values.map(value => ({ signed: String(value) })))
})

it.each(["collect", "preview"] as const)("%s interrupted during preparation does not dispatch another native collect", async terminal => {
  const native = pl.DataFrame().lazy()._ldf as { collect: (engine: string) => Promise<unknown> }
  const prototype = Object.getPrototypeOf(native) as typeof native
  const realCollect = prototype.collect
  const entered = Promise.withResolvers<void>()
  const release = Promise.withResolvers<void>()
  const collect = vi.spyOn(prototype, "collect").mockImplementationOnce(async function(this: typeof native, engine) {
    // Let Distinct's native schema query finish, but keep the compiler waiting for its result.
    const data = await realCollect.call(this, engine)
    entered.resolve()
    await release.promise
    return data
  })
  const controller = new AbortController()
  try {
    const result = Effect.runPromiseExit(terminals[terminal](source.pipe(Frame.distinct("note")))
      .pipe(Effect.provide(Polars.layer)), { signal: controller.signal })
    await entered.promise
    controller.abort()
    const exit = await result
    expect(Exit.isFailure(exit) && Cause.hasInterruptsOnly(exit.cause)).toBe(true)
    release.resolve()
    // Drain the resumed preparation's promise chain before checking for dispatch.
    await setImmediate()
    expect(collect).toHaveBeenCalledTimes(1)
  } finally {
    controller.abort()
    release.resolve()
    collect.mockRestore()
  }
})
