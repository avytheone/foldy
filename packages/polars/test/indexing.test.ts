import { access, mkdtemp, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { Frame } from "@foldy/frame"
import { Polars } from "@foldy/polars"
import { Effect } from "effect"
import pl from "nodejs-polars"
import { afterAll, beforeAll, expect, it } from "vitest"

const run = <A, E>(effect: Effect.Effect<A, E, Frame.Executor>) => Effect.runPromise(effect.pipe(Effect.provide(Polars.layer)))
const local = <A extends object>(frame: Frame<A>) => Effect.runPromise(Frame.collect(frame).pipe(Effect.provide(Frame.local)))
const failure = (effect: Effect.Effect<unknown, unknown, Frame.Executor>) => run(Effect.flip(effect))

const rows = [
  { id: "a", key: "north", flag: true },
  { id: "b", key: "south", flag: false },
  { id: "c", key: "north", flag: false },
  { id: "d", key: "north", flag: true },
  { id: "e", key: null, flag: true },
  { id: "f", key: "south", flag: false },
].map((row, i) => ({ ...row, __frame_loc_key_0: `keep-${i}`, __frame_loc_key_0_: `also-${i}`, __frame_loc_key_1: i }))
type Row = (typeof rows)[number]
const columns = { id: true, key: true, flag: true, __frame_loc_key_0: true, __frame_loc_key_0_: true, __frame_loc_key_1: true } as const
const high = 9007199254740992n
const signedMin = -(2n ** 63n)
const unsignedMax = 2n ** 64n - 1n
const wideRows = [
  { id: "a", signed: high, unsigned: high },
  { id: "b", signed: high + 1n, unsigned: high + 1n },
  { id: "c", signed: signedMin, unsigned: unsignedMax },
  { id: "d", signed: 1n, unsigned: 0n },
]
type Wide = { id: string; signed: number | bigint; unsigned: number | bigint }
type Narrow = { id: string; single: number | string | null; integer: number | bigint }
let dir: string
let native: Frame<Row>, wide: Frame<Wide>, narrow: Frame<Narrow>

function parquet<A extends object>(name: string, data: pl.DataFrame, declared: { readonly [K in keyof A]-?: true }): Frame<A> {
  const path = join(dir, `${name}.parquet`)
  data.writeParquet(path)
  return Polars.scanParquet(path, declared)
}

beforeAll(async () => {
  dir = await mkdtemp(join(tmpdir(), "foldy-polars-index-"))
  native = parquet<Row>("rows", pl.DataFrame(rows), columns)
  const wideData = pl.DataFrame(wideRows.map(row => ({ ...row, signed: String(row.signed), unsigned: String(row.unsigned) }))).lazy()
    .withColumns(pl.col("signed").cast(pl.Int64), pl.col("unsigned").cast(pl.UInt64)).collectSync()
  wide = parquet<Wide>("wide", wideData, { id: true, signed: true, unsigned: true })
  narrow = parquet<Narrow>("narrow", pl.DataFrame({
    id: ["a", "b", "c", "d"], single: pl.Series("single", [0.1, 0, NaN, null], pl.Float32),
    integer: pl.Series("integer", [0xffffffff, 1, 2, 3], pl.UInt32),
  }), { id: true, single: true, integer: true })
})
afterAll(async () => { if (dir) await rm(dir, { recursive: true, force: true }) })

it("clips positional slices like arrays, including exact safe-integer bounds", async () => {
  const max = Number.MAX_SAFE_INTEGER
  const bounds = [
    [0, 3], [2], [-2], [-4, -1], [1, -2], [-8, 2], [-2, 2], [-2, -4], [2, 2],
    [-max], [1, max], [-max, max], [max - 1, max], [0, -max], [2 ** 32, 2 ** 32 + 2],
  ] as const
  for (const [start, end] of bounds) {
    const transform = Frame.slice(start, end)
    const expected = rows.slice(start, end)
    expect(await local(Frame.fromRows(rows).pipe(transform))).toEqual(expected)
    expect(await run(Frame.collect(native.pipe(transform)))).toEqual(expected)
  }
})

it("takes positions in request order after ordering and slicing, retaining repeats", async () => {
  const transform = (input: Frame<Row>) => input.pipe(
    Frame.orderBy($ => [$.id.desc()]), Frame.slice(1, -1), Frame.takeAt([2, 0, -1, 2, -4]),
    Frame.select($ => ({ id: $.id })),
  )
  const query = transform(native)
  const expected = ["c", "e", "b", "c", "e"].map(id => ({ id }))
  expect(await run(Frame.collect(query))).toEqual(await local(transform(Frame.fromRows(rows))))
  expect(await run(Frame.preview(query, { rows: 3 }))).toEqual(expected.slice(0, 3))
  const target = join(dir, "taken.parquet")
  await run(Frame.write(query, Frame.fileTarget("parquet", target)))
  expect((await pl.scanParquet(target).collect()).toRecords()).toEqual(expected)
  const filtered = native.pipe(Frame.takeAt([2, 0, 2]), Frame.where($ => $.id.eq("c")))
  expect(await run(Frame.collect(filtered))).toEqual([rows[2], rows[2]])
})

it("locates duplicate composite keys in source order for every repeated request", async () => {
  const byKey = Frame.indexBy("key", "flag")
  const transform = (input: Frame<Row>) => input.pipe(
    Frame.orderBy($ => [$.id.desc()]), byKey.loc([["south", false], ["north", true], ["south", false], ["north", false]]),
  )
  const query = transform(native)
  const expected = [5, 1, 3, 0, 5, 1, 2].map(i => rows[i]!)
  expect(await run(Frame.collect(query))).toEqual(expected)
  expect(await run(Frame.collect(query))).toEqual(await local(transform(Frame.fromRows(rows))))
  expect(await run(Frame.collect(query.pipe(Frame.takeAt([-1, 0]))))).toEqual([rows[2], rows[5]])
  expect(await run(Frame.collect(native.pipe(Frame.indexBy("key").loc(["north", "north"])))))
    .toEqual([rows[0], rows[2], rows[3], rows[0], rows[2], rows[3]])
})

it("does not let empty output hide any missing label or out-of-range position", async () => {
  const missingTuple = native.pipe(Frame.indexBy("key", "flag").loc([["north", true], ["south", true]]))
  const missingKey = native.pipe(Frame.indexBy("key").loc(["north", "missing"]))
  const cases = [
    [missingTuple, "missing-index-key"], [missingKey, "missing-index-key"],
    [native.pipe(Frame.takeAt([0, rows.length])), "position-out-of-bounds"],
    [native.pipe(Frame.takeAt([0, -rows.length - 1])), "position-out-of-bounds"],
    [native.pipe(Frame.takeAt([0, 2 ** 32])), "position-out-of-bounds"],
    [native.pipe(Frame.takeAt([0, -Number.MAX_SAFE_INTEGER])), "position-out-of-bounds"],
  ] as const
  for (const [query, rule] of cases) {
    const projected = query.pipe(Frame.select($ => ({ id: $.id })))
    const expected = { _tag: "DataViolation", rule }
    expect(await failure(Frame.preview(projected, { rows: 0 }))).toMatchObject(expected)
    expect(await failure(Frame.collect(projected.pipe(Frame.limit(0))))).toMatchObject(expected)
  }
  const dest = join(dir, "missing-result.parquet")
  expect(await failure(Frame.write(missingKey, Frame.fileTarget("parquet", dest))))
    .toMatchObject({ _tag: "DataViolation", rule: "missing-index-key" })
  await expect(access(dest)).rejects.toMatchObject({ code: "ENOENT" })
})

it("keeps strict inner lookups observable under an empty outer address on both executors", async () => {
  for (const [frame, layer] of [[Frame.fromRows(rows), Frame.local], [native, Polars.layer]] as const) {
    const source = frame.pipe(Frame.select($ => ({ id: $.__frame_loc_key_1 })))
    const byId = Frame.indexBy("id")
    for (const [inner, rule] of [
      [source.pipe(byId.loc([999])), "missing-index-key"],
      [source.pipe(Frame.takeAt([999])), "position-out-of-bounds"],
    ] as const) {
      for (const outer of [Frame.slice(0, 0), Frame.takeAt([]), byId.loc([])]) {
        const error = await Effect.runPromise(Frame.collect(inner.pipe(outer)).pipe(Effect.flip, Effect.provide(layer)))
        expect(error).toMatchObject({ _tag: "DataViolation", rule })
      }
    }
  }
})

it("keeps empty request schemas and checks addresses against an empty input", async () => {
  const byKey = Frame.indexBy("key")
  const empty = native.pipe(Frame.limit(0))
  for (const query of [native.pipe(Frame.takeAt([])), native.pipe(byKey.loc([])), empty.pipe(Frame.slice(-99, 4))]) {
    expect(await run(Frame.collect(query.pipe(Frame.select($ => ({ id: $.id })))))).toEqual([])
  }
  expect(await failure(Frame.collect(empty.pipe(Frame.takeAt([0])))))
    .toMatchObject({ _tag: "DataViolation", rule: "position-out-of-bounds" })
  expect(await failure(Frame.collect(empty.pipe(byKey.loc(["north"])))))
    .toMatchObject({ _tag: "DataViolation", rule: "missing-index-key" })
})

it("checks the plan and declared address columns without opening Parquet", async () => {
  const missing = Polars.scanParquet<Row>(join(dir, "no-such-file.parquet"), columns)
  const valid = missing.pipe(Frame.slice(0), Frame.takeAt([100]), Frame.indexBy("key").loc(["absent"]))
  await run(Frame.check(valid))
  expect(await failure(Frame.collect(valid))).toMatchObject({ _tag: "ExecutionFailed" })
  const undeclared = missing.pipe(Frame.select($ => ({ id: $.id }))) as unknown as Frame<Row>
  for (const query of [
    undeclared.pipe(Frame.indexBy("key").loc([])), missing.pipe(Frame.takeAt([0.5])),
    missing.pipe(Frame.slice(0, Number.MAX_SAFE_INTEGER + 1)),
    missing.pipe(Frame.indexBy("key", "flag").loc([["north"] as unknown as readonly [string, boolean]])),
    missing.pipe(Frame.indexBy("key", "key").loc([["north", "north"]])),
  ]) expect(await failure(Frame.check(query))).toMatchObject({ _tag: "InvalidPlan" })
})

it("matches signed and unsigned 64-bit labels exactly and writes unchanged physical keys", async () => {
  const select = Frame.indexBy("signed", "unsigned").loc([[high + 1n, high + 1n], [high, high], [signedMin, unsignedMax], [high + 1n, high + 1n]])
  const query = wide.pipe(select)
  const expected = await local(Frame.fromRows(wideRows).pipe(select))
  const projected = query.pipe(Frame.select($ => ({ id: $.id, unsigned: $.unsigned })))
  expect(await run(Frame.collect(projected))).toEqual(expected.map(({ id, unsigned }) => ({ id, unsigned })))
  const target = join(dir, "matched-wide.parquet")
  await run(Frame.write(query, Frame.fileTarget("parquet", target)))
  const saved = pl.scanParquet(target)
  const schema = (await saved.limit(0).collect()).schema
  expect([schema.signed.variant, schema.unsigned.variant]).toEqual(["Int64", "UInt64"])
  expect((await saved.select([pl.col("id"), pl.col("signed").cast(pl.Utf8), pl.col("unsigned").cast(pl.Utf8)]).collect()).toRecords())
    .toEqual(expected.map(({ id, signed, unsigned }) => ({ id, signed: String(signed), unsigned: String(unsigned) })))
  for (const unmatched of [
    wide.pipe(Frame.indexBy("signed").loc([1])), wide.pipe(Frame.indexBy("signed").loc([2n ** 63n])),
    wide.pipe(Frame.indexBy("unsigned").loc([-1n])), wide.pipe(Frame.indexBy("unsigned").loc([unsignedMax + 1n])),
  ]) expect(await failure(Frame.collect(unmatched))).toMatchObject({ _tag: "DataViolation", rule: "missing-index-key" })
})

it("does not round Float64 labels to Float32 or coerce labels across domains", async () => {
  const bySingle = Frame.indexBy("single"), byInteger = Frame.indexBy("integer")
  const actual = Math.fround(0.1)
  const query = (input: Frame<Narrow>) => input.pipe(bySingle.loc([-0, actual]), Frame.select($ => ({ id: $.id })))
  expect(await run(Frame.collect(query(narrow)))).toEqual(await local(query(Frame.fromRows([
    { id: "a", single: actual, integer: 0xffffffff }, { id: "b", single: 0, integer: 1 }, { id: "c", single: NaN, integer: 2 },
    { id: "d", single: null, integer: 3 },
  ]))))
  expect(await run(Frame.collect(narrow.pipe(byInteger.loc([0xffffffff]), Frame.select($ => ({ id: $.id })))))).toEqual([{ id: "a" }])
  for (const unmatched of [
    narrow.pipe(bySingle.loc([0.1])), narrow.pipe(bySingle.loc([String(actual)])), narrow.pipe(byInteger.loc([1n])),
    narrow.pipe(byInteger.loc([0x100000000])),
  ]) expect(await failure(Frame.collect(unmatched))).toMatchObject({ _tag: "DataViolation", rule: "missing-index-key" })
})
