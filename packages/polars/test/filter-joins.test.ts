import { mkdtemp, rm, stat } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { Frame } from "@foldy/frame"
import { Parquet } from "@foldy/io"
import { Polars } from "@foldy/polars"
import { Effect } from "effect"
import pl from "nodejs-polars"
import { afterAll, beforeAll, expect, test } from "vitest"

const run = <A, E>(effect: Effect.Effect<A, E, Frame.Executor>) =>
  Effect.runPromise(effect.pipe(Effect.provide(Polars.layer)))

let dir: string
beforeAll(async () => { dir = await mkdtemp(join(tmpdir(), "foldy-filter-joins-")) })
afterAll(async () => { if (dir) await rm(dir, { recursive: true, force: true }) })

function source<A extends object>(name: string, data: pl.DataFrame, fields: { readonly [K in keyof A]-?: true }) {
  const path = join(dir, name + ".parquet")
  data.writeParquet(path)
  return Parquet.scan<A>(path, fields)
}

const sales = [
  { id: 11, k: 1 }, { id: 12, k: 1 }, { id: 13, k: 2 }, { id: 14, k: null },
]
const catalog = [{ id: "A", k: 1 }, { id: "B", k: 1 }, { id: "C", k: null }]
type Sale = typeof sales[number]
type Entry = typeof catalog[number]
const on = ["k"] as const
const fields = { id: true, k: true } as const
const modes = ["semi", "anti"] as const

test.each(modes)("%s keeps left order, multiplicities and names through empty inputs and output limits", async how => {
  const a = source<Sale>(how + "-left", pl.DataFrame(sales), fields)
  const b = source<Entry>(how + "-right", pl.DataFrame(catalog), fields)
  const options = { on, how, cardinality: "many-to-many" } as const
  for (const emptyLeft of [false, true]) for (const emptyRight of [false, true]) {
    const plan = Frame.join(emptyLeft ? a.pipe(Frame.limit(0)) : a, emptyRight ? b.pipe(Frame.limit(0)) : b, options)
    const local = Frame.join(Frame.fromRows<Sale>(emptyLeft ? [] : sales), Frame.fromRows<Entry>(emptyRight ? [] : catalog), options)
    const expected = await Effect.runPromise(Frame.collect(local).pipe(Effect.provide(Frame.local)))
    await run(Frame.check(plan))
    expect(await run(Frame.collect(plan))).toEqual(expected)
    expect(await run(Frame.preview(plan, { rows: 1 }))).toEqual(expected.slice(0, 1))
    expect(await run(Frame.collect(plan.pipe(Frame.limit(1))))).toEqual(expected.slice(0, 1))
  }
  const plan = a.pipe(Frame.join(b, options))
  expect(await run(Frame.collect(plan.pipe(Frame.select($ => ({ id: $.id }))))))
    .toEqual(how === "semi" ? [{ id: 11 }, { id: 12 }] : [{ id: 13 }, { id: 14 }])
  expect(await run(Effect.flip(Frame.collect(plan, { maxRows: 1 })))).toBeInstanceOf(Frame.OutputLimitExceeded)
})

test.each(modes)("%s compares widened keys and writes original physical types with no private columns", async how => {
  type Row = Sale & { __frame_join_key: number }
  const a = source<Row>(how + "-typed-left", pl.DataFrame([
    pl.Series("id", [11, 12, 13, 14], pl.UInt16), pl.Series("k", [1, 1, 2, null], pl.Int32),
    pl.Series("__frame_join_key", [1, 2, 3, 4], pl.UInt8),
  ]), { id: true, k: true, __frame_join_key: true })
  const b = source<{ k: number | null; id: { ignored: string } }>(how + "-typed-right", pl.DataFrame({
    k: pl.Series("k", [1, 1, 1.5, null], pl.Float64), id: Array(4).fill({ ignored: "x" }),
  }), { k: true, id: true })
  const plan = Frame.join(a, b, { on, how, cardinality: "many-to-many" })
  const path = join(dir, how + "-result.parquet")
  await run(Frame.write(plan, Parquet.target(path)))
  const data = pl.readParquet(path)
  expect(data.columns).toEqual(["id", "k", "__frame_join_key"])
  expect(data.dtypes.map(t => t.variant)).toEqual(["UInt16", "Int32", "UInt8"])
  const expected = sales.map((r, i) => ({ ...r, __frame_join_key: i + 1 }))
  expect(data.toRecords()).toEqual(how === "semi" ? expected.slice(0, 2) : expected.slice(2))
})

test.each(modes)("%s rejects unmatched duplicate keys before preview, limit or publication", async how => {
  const a = source<{ k: number }>(how + "-repeated-left", pl.DataFrame({ k: [1, 2, 2] }), { k: true })
  const b = source<{ k: number }>(how + "-repeated-right", pl.DataFrame({ k: [1, 3, 3] }), { k: true })
  for (const [cardinality, side] of [["one-to-one", "right"], ["one-to-many", "left"], ["many-to-one", "right"]] as const) {
    const plan = Frame.join(a, b, { on, how, cardinality })
    const path = join(dir, how + cardinality + ".parquet")
    await run(Frame.check(plan))
    for (const operation of [
      Frame.preview(plan, { rows: 0 }), Frame.collect(plan.pipe(Frame.limit(0))), Frame.write(plan, Parquet.target(path)),
    ]) {
      expect(await run(Effect.flip(operation))).toMatchObject({
        _tag: "DataViolation", rule: "duplicate-join-key", message: expect.stringContaining(side),
      })
    }
    await expect(stat(path)).rejects.toMatchObject({ code: "ENOENT" })
  }
})

test.each(modes)("%s ignores incomplete components in matching and both uniqueness checks", async how => {
  type Key = { k: number | null; zone: string | null }
  const missing = [{ k: null, zone: "n" }, { k: 1, zone: null }]
  const rows = [{ k: 1, zone: "n" }, ...missing, { k: 1, zone: "s" }, ...missing]
  const a = source<Key>(how + "-multi-a", pl.DataFrame(rows), { k: true, zone: true })
  const b = source<Key>(how + "-multi-b", pl.DataFrame([rows[0]!, ...missing, ...missing]), { k: true, zone: true })
  const plan = Frame.join(a, b, { on: ["k", "zone"], how, cardinality: "one-to-one" })
  expect(await run(Frame.collect(plan))).toEqual(how === "semi" ? [rows[0]] : rows.slice(1))
})

test.each(modes)("%s preserves signed zeros and matches NaN but never physical null keys", async how => {
  type Row = { k: number | null }
  const input = [{ k: -0 }, { k: null }, { k: NaN }, { k: 0 }, { k: 1 }]
  const lookup = [{ k: 0 }, { k: NaN }, { k: null }]
  const values = source<Row>(how + "-floats", pl.DataFrame(input), { k: true })
  const keys = source<Row>(how + "-lookup", pl.DataFrame(lookup), { k: true })
  const none = source<Row>(how + "-nulls", pl.DataFrame(input).withColumns(pl.lit(null).alias("k")), { k: true })
  const filter = (a: Frame<Row>, b: Frame<Row>) =>
    run(Frame.collect(Frame.join(a, b, { on, how, cardinality: "many-to-one" })))
  expect(await filter(values, keys)).toEqual(how === "semi" ? [input[0], input[2], input[3]] : [input[1], input[4]])
  expect(await filter(values, none)).toEqual(how === "semi" ? [] : input)
  for (const right of [keys, none]) {
    expect(await filter(none, right)).toEqual(how === "semi" ? [] : input.map(() => ({ k: null })))
  }
})

test("validates keys without opening files and rejects incompatible native key types at execution", async () => {
  const a = Parquet.scan<Sale>("missing-a.parquet", fields)
  const b = Parquet.scan<Entry>("missing-b.parquet", fields)
  const nums = source<{ k: number }>("nums", pl.DataFrame({ k: [1] }), { k: true })
  const text = source<{ k: string }>("text", pl.DataFrame({ k: ["1"] }), { k: true })
  for (const how of modes) {
    const options = { on, how, cardinality: "many-to-many" } as const
    await run(Frame.check(Frame.join(a, b, options)))
    const broken = Frame.join(a, b.pipe(Frame.select($ => ({ id: $.id }))) as Frame<Entry>, options)
    expect(await run(Effect.flip(Frame.check(broken)))).toBeInstanceOf(Frame.InvalidPlan)
    const unsupported = Frame.join(nums, text, options)
    await run(Frame.check(unsupported))
    expect(await run(Effect.flip(Frame.collect(unsupported)))).toBeInstanceOf(Frame.UnsupportedOperation)
  }
})
