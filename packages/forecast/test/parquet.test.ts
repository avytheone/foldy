import { mkdtemp, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Forecast } from "@foldy/forecast"
import { Parquet } from "@foldy/io"
import { Polars } from "@foldy/polars"
import pl from "nodejs-polars"
import { expect, test } from "vitest"
import { schedule } from "../examples/backtest.ts"
import { Demand } from "../examples/components.ts"
import { history, sales } from "../examples/relay.ts"
import { daily, through, volume, Weekly } from "../examples/week-11.ts"

test("projects and sorts an unordered Parquet series, then forecasts locally without a file", async () => {
  const temp = await mkdtemp(join(tmpdir(), "foldy-forecast-"))
  try {
    const file = join(temp, "relay.parquet")
    const input = sales.toReversed().map(row => ({ ...row, unused: "Relay" }))
    pl.DataFrame(input).withColumns(pl.col("day").cast(pl.Float64), pl.col("copies").cast(pl.Float64)).writeParquet(file)
    const source = Parquet.scan<typeof input[number]>(file, { day: true, copies: true, unused: true })
    const DemandJson = Schema.fromJsonString(Demand.Fitted)
    const Mixed = Forecast.HoltWinters(Demand.id, {
      ...daily, version: 1, period: 7, value: $ => $.copies,
    })
    const task = Effect.gen(function*() {
      const fit = yield* Demand.fit(source)
      const checked = yield* Forecast.backtest(source, Demand, schedule)
      const selected = source.pipe(Frame.select(through(70)))
      const weekly = yield* selected.pipe(Forecast.fit(Weekly))
      expect((yield* selected.pipe(volume)).n).toBe(70)
      expect(yield* weekly.total(schedule)).toMatchObject({ startTime: 71, endTime: 77, prediction: 33 })
      const replay = yield* selected.pipe(Forecast.backtest(Weekly, schedule))
      const mixed = yield* Mixed.fit(source)
      expect(Schema.encodeSync(Mixed.Fitted)(mixed)).toEqual(Schema.encodeSync(Demand.Fitted)(fit))
      const small = Forecast.Naive("small", {
        version: 1, requires: { day: Schema.Number, copies: Schema.Number },
        time: $ => $.day, value: $ => $.copies.mul(2), maxRows: 83,
      })
      expect(yield* Effect.flip(small.fit(source))).toMatchObject({ _tag: "OutputLimitExceeded" })
      return { json: yield* Schema.encodeEffect(DemandJson)(fit), checked, replay }
    })
    const { json, checked, replay } = await Effect.runPromise(task.pipe(Effect.provide(Polars.layerReadOnly)))
    const local = Effect.gen(function*() {
      const localReplay = yield* Weekly.backtest(history.pipe(Frame.limit(70)), schedule)
      expect(yield* Frame.collect(replay.predictions)).toEqual(yield* Frame.collect(localReplay.predictions))
      expect(json).toEqual(yield* Schema.encodeEffect(DemandJson)(yield* Demand.fit(history)))
      const expected = yield* Demand.backtest(history, schedule)
      expect(checked.metrics).toEqual(expected.metrics)
      expect(yield* Frame.collect(checked.totals)).toEqual(yield* Frame.collect(expected.totals))
      const fit = yield* Schema.decodeUnknownEffect(DemandJson)(json)
      expect((yield* Frame.collect(yield* fit.predict(schedule)))[0]!.time).toBe(85)
    })
    await Effect.runPromise(local.pipe(Effect.provide(Frame.local)))
  } finally {
    await rm(temp, { recursive: true, force: true })
  }
})
