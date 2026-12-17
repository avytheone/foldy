import { mkdtemp, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { Frame } from "@foldy/frame"
import { Parquet } from "@foldy/io"
import { Polars } from "@foldy/polars"
import { Stats } from "@foldy/stats"
import { Effect, Schema } from "effect"
import pl from "nodejs-polars"
import { expect, test } from "vitest"
import { forecast, load, Sales, train, upcoming } from "../examples/sales.ts"
import { close, reference, rows } from "./fixtures.ts"

test("a locally trained Sales layer scores an unlabeled Parquet schedule", async () => {
  const dir = await mkdtemp(join(tmpdir(), "foldy-schedule-"))
  try {
    const file = join(dir, "upcoming.parquet")
    const [json, schedule, expected] = await Effect.runPromise(
      Effect.all([train, Frame.collect(upcoming), forecast]).pipe(Effect.provide(Frame.local)),
    )
    pl.DataFrame([...schedule]).withColumns(pl.col("visitors").cast(pl.Float64), pl.col("price").cast(pl.Float64)).writeParquet(file)
    const scan = Parquet.scan<typeof schedule[number]>(file, { visitors: true, price: true, slot: true })
    const scored = await Effect.runPromise(Sales.predict(scan).pipe(
      Effect.flatMap(Frame.collect), Effect.provide(load(json)), Effect.provide(Polars.layerReadOnly),
    ))
    expect(scored.map(({ expectedSales, ...rest }) => rest)).toEqual(schedule)
    close(scored.map(row => row.expectedSales), expected.map(row => row.expectedSales), 12)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test("fit, score and summarize on Parquet without changing executors", async () => {
  const dir = await mkdtemp(join(tmpdir(), "foldy-models-"))
  try {
    const file = join(dir, "sales.parquet")
    const data = rows.map((row, i) => ({
      ...row, q: reference.queue[i]!, hours: reference.hours[i]!, id: "s" + i, _foldy_0: "private",
    }))
    pl.DataFrame(data).withColumns(...["x", "q", "y", "hours"].map(key => pl.col(key).cast(pl.Float64))).writeParquet(file)
    const source = Parquet.scan<typeof data[number]>(file, { x: true, q: true, y: true, hours: true, group: true, id: true, _foldy_0: true })
    const task = Effect.gen(function*() {
      const descriptive = yield* Stats.describe(source, { value: $ => $.x })
      expect(descriptive.variance).toBeCloseTo(reference.shape.variance, 10)
      const association = yield* Stats.correlation(source, { x: $ => $.x, y: $ => $.y })
      expect(association.coefficient).toBeCloseTo(reference.association["two-sided"].pearson[0]!, 10)
      const Sample = Schema.Struct({ x: Schema.Number, q: Schema.Number })
      const selectors = { value: Frame.field(Sample, "x").read, clusterBy: Frame.field(Sample, "q").read }
      const interval = yield* source.pipe(Stats.bootstrapMean(selectors))
      const expected = yield* Stats.bootstrapMean(data, selectors)
      expect(interval).toMatchObject({ ...expected, clusters: 5, n: 12 })
      const local = yield* Stats.bootstrapMean(Frame.fromRows(data), selectors).pipe(Effect.provide(Frame.local))
      expect(local).toEqual(interval)
      class Profile extends Stats.Pca("test/parquet/Profile", {
        version: 1, requires: { x: Schema.Number, y: Schema.Number }, trainOnly: { id: Schema.String },
        rowOrder: ["id"], columns: $ => ({ a: $.x, b: $.y }), axes: ["first"], maxRows: 12,
      }) {}
      const pca = yield* Profile.fit(source)
      const scores = yield* Frame.collect(source.pipe(pca.project))
      expect(scores).toHaveLength(data.length)
      expect(scores.reduce((sum, row) => sum + row.first ** 2, 0) / 11).toBeCloseTo(pca.axes.first.eigenvalue, 9)
      expect(yield* Effect.flip(source.pipe(Stats.pca({
        rowOrder: ["id"], columns: $ => ({ x: $.x }), axes: ["one"], maxRows: 11,
      })))).toMatchObject({ _tag: "OutputLimitExceeded" })
      const { diagnostics } = yield* Stats.olsInfluence(source, {
        key: $ => $.id, response: $ => $.y, predictors: $ => ({ traffic: $.x, time: $.q }),
      })
      const diagnosticRows = yield* Frame.collect(diagnostics).pipe(Effect.provide(Frame.local))
      close(diagnosticRows.map(r => r.cooksDistance), reference.influence.cooks)
      class Rates extends Stats.Glm("test/parquet/Rates", {
        version: 1, as: "score", requires: { x: Schema.Number, q: Schema.Number, hours: Schema.Number },
        trainOnly: { y: Schema.Number },
        family: "poisson", response: $ => $.y, predictors: $ => ({ hours: $.x, q: $.q }), exposure: $ => $.hours,
      }) {}
      const rates = yield* Rates.fit(source)
      const restored = Schema.decodeSync(Rates.Fitted)(Schema.encodeSync(Rates.Fitted)(rates))
      const forecast = yield* Rates.predict(source).pipe(Effect.provideService(Rates.Current, restored))
      const counts = yield* Frame.collect(forecast)
      close(counts.map(row => row.score), reference.regression.rates.fitted, 8)
      const invalid = Stats.predict(rates, source, {
        as: "bad", predictors: $ => ({ hours: $.x, q: $.q }), exposure: $ => $.q,
      })
      expect(yield* Effect.flip(Frame.collect(invalid))).toMatchObject({ _tag: "DataViolation" })
      // @ts-expect-error Runtime collision checks must happen before opening the source.
      expect(yield* Effect.flip(Frame.check(Stats.predict(rates, source, { as: "x" })))).toMatchObject({ _tag: "InvalidPlan" })
      // @ts-expect-error Missing training features fail before the executor touches Parquet.
      const missing = Stats.predict(rates, source, { as: "score", predictors: $ => ({ q: $.q }) })
      expect(yield* Effect.flip(Frame.check(missing))).toMatchObject({ _tag: "InvalidPlan" })
      for (const kind of ["ols", "poisson", "binomial"] as const) {
        const model = kind === "ols" ? yield* source.pipe(Stats.ols({
          response: $ => $.y, predictors: $ => ({ q: $.x, x: $.q }), maxRows: 12,
        })) : kind === "poisson" ? yield* Stats.glm(source, {
          family: kind, response: $ => $.y, predictors: $ => ({ q: $.x, x: $.q }),
        }) : yield* Stats.glm(source, {
          family: kind, response: $ => $.group, predictors: $ => ({ q: $.x, x: $.q }),
        })
        const query = source.pipe(Stats.predict(model, { as: "score" }))
        yield* Frame.check(query)
        const scored = yield* Frame.collect(query)
        close(scored.map(s => s.score), reference.regression[kind].fitted, 7)
        expect(scored.map(({ score, ...rest }) => rest)).toEqual(data)
        const report = yield* query.pipe(
          Frame.where($ => $.x.gt(5)),
          Frame.summarize($ => ({ average: Frame.mean($.score) })),
          Frame.collect,
        )
        expect(report[0]!.average).toBeCloseTo(scored.slice(1).reduce((a, b) => a + b.score, 0) / 11, 12)
      }
      const limit = yield* Effect.flip(Stats.ols(source, { response: $ => $.y, predictors: $ => ({ x: $.x }), maxRows: 3 }))
      expect(limit).toMatchObject({ _tag: "OutputLimitExceeded", maxRows: 3 })
    })
    await Effect.runPromise(task.pipe(Effect.provide(Polars.layerReadOnly)))
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})
