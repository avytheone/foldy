import { Forecast, type Backtest, type FittedForecast, type SeriesInput, type SeriesOptions } from "@foldy/forecast"
import { Frame } from "@foldy/frame"
import type { ColumnSchemas, RequiredColumns } from "@foldy/frame/adapter"
import { Selection } from "@foldy/frame/selection"
import { type Analysis, type Description, Stats, type WithFields } from "@foldy/stats"
import { Context, Schema } from "effect"
import { expectTypeOf } from "vitest"

const Sale = Schema.Struct({
  day: Schema.Int, copies: Schema.Int, album: Schema.String, returned: Schema.Boolean, extra: Schema.Number,
}).pipe(Selection.withOptics)
const time = Sale.optic($ => $.day)
const value = Frame.field(Sale, "copies")
const requires = { day: Sale.fields.day, copies: Sale.fields.copies }
const input = { requires, time, value } satisfies SeriesInput<typeof requires>
const daily = Forecast.series(input)
const mixed = Forecast.series({ requires, time, value: $ => $.copies.mul(2) })
const shifted = Forecast.series({ requires, time: $ => $.day.add(7), value })
const callbacks = Forecast.series({ requires, time: $ => $.day, value: $ => $.copies })
const readers = Forecast.series<typeof requires>({ requires, time: time.read, value: value.read })
const selection = Selection.where(daily.time.when(t => t.gt(0))).select(time, value)
const demand = Stats.describe(daily.value)
class Latest extends Forecast.Naive("test/Latest", { ...daily, version: 3 }) {}
class Average extends Forecast.Mean("test/Average", { version: 1, requires, time, value }) {}

class Feed extends Context.Service<Feed, string>()("test/ForecastFieldFeed") {}
type Row = RequiredColumns<typeof requires>
type Result<M> = Analysis<M, "offline", Feed>

export function contracts(history: Frame<Row, "offline", Feed>, fields: Frame.Fields<Row>) {
  const sample = history.pipe(Frame.select(selection))
  const options = { initial: 7, horizon: 1 }
  expectTypeOf(daily.time).toEqualTypeOf<typeof time>()
  expectTypeOf(daily.value).toEqualTypeOf<typeof value>()
  expectTypeOf(mixed.time).toEqualTypeOf<typeof time>()
  expectTypeOf(shifted.value).toEqualTypeOf<typeof value>()
  expectTypeOf(callbacks).toEqualTypeOf<SeriesOptions<typeof requires>>()
  expectTypeOf(readers).toEqualTypeOf<typeof callbacks>()
  expectTypeOf(sample.pipe(demand)).toEqualTypeOf<Result<Description>>()
  expectTypeOf(sample.pipe(Forecast.fit(Latest))).toEqualTypeOf<Result<FittedForecast<"test/Latest", 3, "naive">>>()
  expectTypeOf(Forecast.fit(history, Average)).toEqualTypeOf<Result<typeof Average.Fitted.Type>>()
  expectTypeOf(sample.pipe(Forecast.backtest(Latest, options))).toEqualTypeOf<Result<Backtest>>()
  expectTypeOf(Forecast.backtest(history, Average, options)).toEqualTypeOf<Result<Backtest>>()
  callbacks.time(fields)
  readers.value(fields)
  mixed.value(fields)
  shifted.time(fields)
  // @ts-expect-error The schema of a field may contain extra columns, but the field must be declared in requires.
  Forecast.series({ requires, time: Sale.optic("extra"), value })
  // @ts-expect-error A text field is not a measurement.
  Forecast.series({ requires: Sale.fields, time, value: Sale.optic("album") })
  // @ts-expect-error Time keys must be numeric too.
  Forecast.Drift("test/flag", { version: 1, requires: Sale.fields, time: Sale.optic("returned"), value })
  // @ts-expect-error A numeric field cannot select a text column of the same name.
  Forecast.Naive("test/type", { version: 1, requires: { ...requires, day: Schema.String }, time, value })
  // @ts-expect-error A mixed callback cannot see columns outside requires.
  Forecast.series({ requires, time, value: $ => $.extra })
  // @ts-expect-error The input must provide the time column.
  history.pipe(Frame.select(value), Forecast.fit(Latest))
  // @ts-expect-error A backtest requires the observations.
  Forecast.backtest(history.pipe(Frame.select(time)), Average, options)
  // @ts-expect-error A seasonal method still needs its period.
  Forecast.HoltWinters("test/period", { ...daily, version: 1 })
  // @ts-expect-error Unknown options cannot sneak through the field overload.
  Forecast.series({ requires, time, value, maxRow: 30 })
}

export function reuse<C extends ColumnSchemas>(old: SeriesOptions<C>, next: WithFields<SeriesOptions<C>>) {
  const classic: SeriesOptions<C> = Forecast.series(old)
  const daily: SeriesInput<C> = Forecast.series(next)
  return Forecast.Naive("test/legacy", { ...classic, ...daily, version: 1 })
}
