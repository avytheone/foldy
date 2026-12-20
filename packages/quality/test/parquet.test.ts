import { mkdtemp, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { Frame, Time } from "@foldy/frame"
import { Parquet } from "@foldy/io"
import { Polars } from "@foldy/polars"
import { Quality } from "@foldy/quality"
import { Effect } from "effect"
import pl from "nodejs-polars"
import { expect, test } from "vitest"
import { catalog, type CatalogRow, conflicts, prepare, review, rules } from "../examples/catalog.ts"

async function withParquet(rows: readonly CatalogRow[], use: (input: Frame<CatalogRow>) => Promise<void>) {
  const dir = await mkdtemp(join(tmpdir(), "foldy-quality-"))
  try {
    const path = join(dir, "catalog.parquet")
    pl.DataFrame([
      pl.Series("id", rows.map(r => r.id), pl.Int32),
      pl.Series("sku", rows.map(r => r.sku), pl.String),
      pl.Series("delta", rows.map(r => r.delta), pl.Float64),
      pl.Series("fee", rows.map(r => r.fee), pl.Float64),
      pl.Series("at", rows.map(r => r.at), pl.String),
    ]).writeParquet(path)
    await use(Parquet.scan<CatalogRow>(path, { id: true, sku: true, delta: true, fee: true, at: true }))
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
}

const native = <A, E>(query: Effect.Effect<A, E, Frame.Executor>) =>
  Effect.runPromise(query.pipe(Effect.provide(Polars.layerReadOnly)))

function measurements(source: Frame<CatalogRow>) {
  return Effect.gen(function*() {
    const before = yield* source.pipe(Quality.profile("sku", "fee"))
    const clean = source.pipe(prepare)
    yield* Frame.check(clean)
    const after = yield* clean.pipe(Quality.profile("sku", "fee"))
    const flags = yield* Quality.profile(clean, "instant", "day", "invalidAt", "magnitude")
    const report = Quality.assess(after, rules)
    const conflictIds = yield* conflicts(clean)
    return { before, after, flags, impact: Quality.diff(before, after), report, conflictIds }
  })
}

test.each([
  { name: "Side B", rows: catalog },
  { name: "empty", rows: [] },
  { name: "all missing", rows: [{ id: 1, sku: null, delta: null, fee: null, at: null }] },
  { name: "valid", rows: [catalog[0]!, catalog[4]!].map((row, id) => ({ ...row, sku: "x-" + id })) },
])("native Parquet agrees with local rows, profiles and conflict IDs for $name", async ({ rows }) => {
  await withParquet(rows, async source => {
    const local = Frame.fromRows<CatalogRow>(rows)
    const expected = await Effect.runPromise(measurements(local).pipe(Effect.provide(Frame.local)))
    expect(await native(measurements(source))).toEqual(expected)
    // Row export is a separate, explicitly bounded parity test on this fixture.
    const expectedRows = await Effect.runPromise(local.pipe(prepare, Frame.collect, Effect.provide(Frame.local)))
    expect(await native(source.pipe(prepare, Frame.collect({ maxRows: 5 })))).toEqual(expectedRows)
  })
})

test("unsupported native requests never turn into a local scan or a soft parse", async () => {
  const source = Parquet.scan<CatalogRow>("missing.parquet", { id: true, sku: true, delta: true, fee: true, at: true })
  await native(Frame.check(source.pipe(prepare)))
  expect(await native(Effect.flip(review(source)))).toBeInstanceOf(Frame.UnsupportedOperation)
  const strict = source.pipe(Frame.derive($ => ({ instant: Time.parseInstant($.at) })))
  expect(await native(Effect.flip(strict.pipe(Quality.profile("instant"))))).toBeInstanceOf(Frame.UnsupportedOperation)
  const localRows = Frame.fromRows(catalog).pipe(Quality.profile("sku"))
  expect(await native(Effect.flip(localRows))).toBeInstanceOf(Frame.UnsupportedOperation)
})
