import { mkdtemp, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { Frame } from "@foldy/frame"
import { rowExpressionScope } from "@foldy/frame/adapter"
import { Selection } from "@foldy/frame/selection"
import { Parquet } from "@foldy/io"
import { Polars } from "@foldy/polars"
import { Effect, Schema } from "effect"
import pl from "nodejs-polars"
import { afterAll, beforeAll, expect, it } from "vitest"

const Offer = Schema.Struct({ price: Schema.NullOr(Schema.Number), copies: Schema.Number }).pipe(Selection.withOptics)
const title = Frame.field(Schema.Struct({ title: Schema.String }), "title")
const price = Offer.optic("price")
const copies = Offer.optic($ => $.copies)
const sale = price.when(p => p.gte(20))
type Listing = { title: string; details: { offer: typeof Offer.Type | null } | null }
const rows: Listing[] = [
  { title: "Orbit", details: { offer: { price: 0, copies: 4 } } },
  { title: "Relay", details: { offer: { price: 20, copies: 2 } } },
  { title: "Mono", details: { offer: { price: 22, copies: 6 } } },
  { title: "Test", details: { offer: { price: null, copies: 1 } } },
  { title: "Promo", details: { offer: null } },
  { title: "Demo", details: null },
]
const scan = (path: string) => Parquet.scan<Listing>(path, { title: true, details: true })
const run = <A, E>(effect: Effect.Effect<A, E, Frame.Executor>) =>
  Effect.runPromise(effect.pipe(Effect.provide(Polars.layerReadOnly)))
const tags = (source: Frame<Listing>) => source.pipe(
  Frame.select($ => ({ title: $.title, price: price.read($.details.offer) })),
  Frame.derive(sale.over(p => p.sub(2))),
  Frame.select(title, price),
)

let dir: string
let source: Frame<Listing>
beforeAll(async () => {
  dir = await mkdtemp(join(tmpdir(), "foldy-fields-"))
  const file = join(dir, "catalog.parquet")
  const offer = pl.struct([pl.col("price").cast(pl.Float64), pl.col("copies").cast(pl.Float64)])
  const details = pl.struct([pl.when(pl.col("hasOffer")).then(offer).otherwise(pl.lit(null)).alias("offer")])
  pl.DataFrame(rows.map(row => ({
    title: row.title, price: row.details?.offer?.price ?? null, copies: row.details?.offer?.copies ?? null,
    hasOffer: row.details?.offer != null, hasDetails: row.details != null,
  }))).select(pl.col("title"), pl.when(pl.col("hasDetails")).then(details).otherwise(pl.lit(null)).alias("details"))
    .writeParquet(file)
  source = scan(file)
})
afterAll(async () => { if (dir) await rm(dir, { recursive: true, force: true }) })

it("reads native struct paths, propagating missing parents and preserving zero", async () => {
  const local = await Effect.runPromise(Frame.collect(tags(Frame.fromRows(rows))).pipe(Effect.provide(Frame.local)))
  expect(local.map(price.read)).toEqual([0, 18, 20, null, null, null])
  expect(await run(Frame.collect(tags(source)))).toEqual(local)
  const stock = source.pipe(Frame.select($ => ({ copies: copies.read($.details.offer) })))
  expect((await run(Frame.collect(stock))).map(row => row.copies)).toEqual([4, 2, 6, 1, null, null])
  const eligible = source.pipe(
    Frame.where($ => sale($.details.offer)),
    Frame.summarize($ => ({ total: Frame.sum(price.read($.details.offer)), n: Frame.count() })),
  )
  expect(await run(Frame.collect(eligible))).toEqual([{ total: 42, n: 2 }])
})

it("applies conditional updates only to selected values", async () => {
  const aboveZero = price.when(p => p.gt(0))
  const log = tags(source).pipe(Frame.derive(aboveZero.over(p => p.log())))
  const values = (await run(Frame.collect(log))).map(price.read)
  expect(values[0]).toBe(0)
  expect(values[1]).toBeCloseTo(Math.log(18))
  expect(values[2]).toBeCloseTo(Math.log(20))
  expect(values.slice(3)).toEqual([null, null, null])
  const selected = Frame.where(tags(source), sale)
  expect(await run(Frame.collect(selected))).toEqual([{ title: "Mono", price: 20 }])
})

it("reuses a condition across columns for selection and update, then reads by position", async () => {
  const Stock = Schema.Struct({ copies: Schema.NullOr(Schema.Number) })
  const many = Selection.where(Stock, $ => $.copies.gt(3))
  const project = (input: Frame<Listing>) => input.pipe(Frame.select($ => ({
    title: $.title, price: price.read($.details.offer), copies: copies.read($.details.offer),
  })))
  const offers = project(source)
  expect(await run(Frame.collect(Frame.select(offers, many.select(title, price))))).toEqual([
    { title: "Orbit", price: 0 }, { title: "Mono", price: 22 },
  ])
  const revise = Frame.update(many.select(price), p => p.add(1))
  const local = await Effect.runPromise(Frame.collect(revise(project(Frame.fromRows(rows)))).pipe(Effect.provide(Frame.local)))
  expect(local.map(price.read)).toEqual([1, 20, 23, null, null, null])
  expect(await run(Frame.collect(revise(offers)))).toEqual(local)
  const ends = Selection.takeAt([2, -1, 2]).select(price)
  expect(await run(Frame.collect(offers.pipe(revise, Frame.select(ends))))).toEqual([{ price: 23 }, { price: null }, { price: 23 }])
  const middle = Selection.slice(1, 3).select(price)
  expect(await run(Frame.collect(offers.pipe(revise, Frame.select(middle))))).toEqual([{ price: 20 }, { price: 23 }])
})

it("checks names and scopes without opening the file", async () => {
  const missing = scan(join(dir, "absent.parquet"))
  await run(Frame.check(tags(missing)))
  const foreign = price.read(rowExpressionScope<Listing>().fields.details.offer)
  const invalid = missing.pipe(Frame.select(() => ({ price: foreign })))
  expect(await run(Effect.flip(Frame.check(invalid)))).toBeInstanceOf(Frame.InvalidPlan)
  const unsafe = Parquet.scan<{ offer: { "*": number } }>("missing.parquet", { offer: true })
    .pipe(Frame.select($ => ({ value: $.offer["*"] })))
  expect(await run(Effect.flip(Frame.check(unsafe)))).toBeInstanceOf(Frame.UnsupportedOperation)
})
