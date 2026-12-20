import { mkdtemp, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { Frame, type Time } from "@foldy/frame"
import { Parquet } from "@foldy/io"
import { Polars } from "@foldy/polars"
import { Quality } from "@foldy/quality"
import { Effect } from "effect"
import pl from "nodejs-polars"
import { afterAll, beforeAll, expect, test } from "vitest"
import { reconcile, type Stock } from "../../frame/examples/outer-reconciliation.ts"
import { atSale, type Price, type Sale } from "../examples/prices-at-sale.ts"

const native = <A, E>(query: Effect.Effect<A, E, Frame.Executor>) =>
  Effect.runPromise(query.pipe(Effect.provide(Polars.layerReadOnly)))

let dir: string
beforeAll(async () => { dir = await mkdtemp(join(tmpdir(), "foldy-reconciliation-")) })
afterAll(async () => { if (dir) await rm(dir, { recursive: true, force: true }) })

function source<A extends object>(name: string, columns: pl.Series[], fields: { readonly [K in keyof A]-?: true }) {
  const path = join(dir, name + ".parquet")
  pl.DataFrame(columns).writeParquet(path)
  return Parquet.scan<A>(path, fields)
}

test("two-sided reconciliation preserves order and unmatched keys on real files", async () => {
  const a: Stock[] = [{ sku: "R", units: 2 }, { sku: "D", units: 0 }, { sku: null, units: 7 }]
  const b: Stock[] = [{ sku: "O", units: 4 }, { sku: "R", units: 1 }, { sku: null, units: 8 }]
  const stock = (name: string, rows: Stock[]) => source<Stock>(name, [
    pl.Series("sku", rows.map(r => r.sku), pl.String), pl.Series("units", rows.map(r => r.units), pl.Int32),
  ], { sku: true, units: true })
  for (const left of [a, []]) for (const right of [b, []]) {
    const plan = reconcile(stock("list", left), stock("counts", right))
    const local = reconcile(Frame.fromRows(left), Frame.fromRows(right))
    const expected = await Effect.runPromise(Frame.collect(local).pipe(Effect.provide(Frame.local)))
    await native(Frame.check(plan))
    expect(await native(Frame.collect(plan, { maxRows: 5 }))).toEqual(expected)
  }
})

test("price lookup on Parquet respects ties, gaps, ambiguous quotes and the inclusive age bound", async () => {
  const ms = (n: number) => n as Time.Instant
  const sales: Sale[] = [
    { id: 2, sku: "R", soldAt: ms(200) }, { id: 1, sku: "R", soldAt: ms(120) },
    { id: 3, sku: "R", soldAt: ms(300) }, { id: 4, sku: "R", soldAt: ms(301) },
    { id: 5, sku: "O", soldAt: ms(200) }, { id: 6, sku: null, soldAt: ms(200) },
    { id: 7, sku: "R", soldAt: null },
  ]
  const prices: Price[] = [
    { sku: "R", effectiveAt: ms(200), cents: 1000 }, { sku: "O", effectiveAt: ms(201), cents: 12 },
    { sku: "R", effectiveAt: ms(100), cents: 0 },
  ]
  const input = source<Sale>("sales", [
    pl.Series("id", sales.map(r => r.id), pl.Int32), pl.Series("sku", sales.map(r => r.sku), pl.String),
    pl.Series("soldAt", sales.map(r => r.soldAt), pl.Float64),
  ], { id: true, sku: true, soldAt: true })
  const quotes = (rows: Price[]) => source<Price>("prices", [
    pl.Series("sku", rows.map(r => r.sku), pl.String), pl.Series("cents", rows.map(r => r.cents), pl.Int32),
    pl.Series("effectiveAt", rows.map(r => r.effectiveAt), pl.Float64),
  ], { sku: true, cents: true, effectiveAt: true })

  for (const rows of [prices, []]) for (const includeEqual of [true, false]) {
    const policy = { includeEqual, maxAgeMs: 100 }
    const plan = atSale(input, quotes(rows), policy)
    const local = atSale(Frame.fromRows(sales), Frame.fromRows(rows), policy)
    const expected = await Effect.runPromise(Frame.collect(local).pipe(Effect.provide(Frame.local)))
    await native(Frame.check(plan))
    expect(await native(Frame.collect(plan, { maxRows: sales.length }))).toEqual(expected)
    const profile = await native(plan.pipe(Quality.profile("matched")))
    expect(profile.columns.matched.missing).toBe(expected.filter(r => r.matched === null).length)
  }
  const plan = atSale(input, quotes([...prices, prices[0]!]), { maxAgeMs: 100, includeEqual: true })
  expect(await native(Effect.flip(Frame.preview(plan, { rows: 0 })))).toMatchObject({
    _tag: "DataViolation", rule: "duplicate-join-key",
  })
})
