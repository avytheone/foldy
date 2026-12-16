import type { Frame } from "@foldy/frame"
import { Forecast, type Backtest, type ForecastTotal, type Prediction } from "@foldy/forecast"
import type { Analysis, StatsError } from "@foldy/stats"
import { Context, Effect, Schema } from "effect"
import { expectTypeOf } from "vitest"
import { Demand } from "../examples/components.ts"
import { daily, LastWeek } from "../examples/relay.ts"

class Feed extends Context.Service<Feed, string>()("test/Feed") {}
type Training = { day: number; copies: number; album: string }
const options = { initial: 28, horizon: 7 }

export function contract(
  frame: Frame<Training, "read", Feed>, incomplete: Frame<{ day: number }>, wrong: Frame<{ day: string; copies: number }>,
  model: typeof Demand.Fitted.Type,
) {
  type Fit = Analysis<typeof model, "read", Feed>
  type Active = Effect.Services<typeof Demand.Current>
  expectTypeOf(frame.pipe(Demand.fit)).toEqualTypeOf<Fit>()
  expectTypeOf(Forecast.fit(frame, Demand)).toEqualTypeOf<Fit>()
  expectTypeOf(frame.pipe(Forecast.fit(Demand))).toEqualTypeOf<Fit>()
  expectTypeOf(Forecast.backtest(frame, Demand, options)).toEqualTypeOf<Analysis<Backtest, "read", Feed>>()
  expectTypeOf(frame.pipe(Forecast.backtest(Demand, options))).toEqualTypeOf<Analysis<Backtest, "read", Feed>>()
  expectTypeOf(model.predict(options)).toEqualTypeOf<Effect.Effect<Frame<Prediction>, StatsError>>()
  expectTypeOf(model.total(options)).toEqualTypeOf<Effect.Effect<ForecastTotal, StatsError>>()
  expectTypeOf(Demand.predict(options)).toEqualTypeOf<Effect.Effect<Frame<Prediction>, StatsError, Active>>()
  expectTypeOf(Demand.total(options)).toEqualTypeOf<Effect.Effect<ForecastTotal, StatsError, Active>>()
  expectTypeOf(model.parameters.method).toEqualTypeOf<"holtWinters">()
  expectTypeOf(model.parameters.season).toEqualTypeOf<readonly number[]>()
  expectTypeOf(Schema.decodeUnknownEffect(Demand.Fitted)({})).toEqualTypeOf<Effect.Effect<typeof model, Schema.SchemaError>>()
  // @ts-expect-error Cannot train without a label.
  Demand.fit(incomplete)
  // @ts-expect-error Missing selected columns also fail in a pipe.
  incomplete.pipe(Forecast.fit(Demand))
  // @ts-expect-error The key must already be decoded.
  Forecast.fit(wrong, Demand)
  // @ts-expect-error A backtest must see complete training and test rows.
  Forecast.backtest(incomplete, Demand, options)
  // @ts-expect-error Incompatible keys are rejected in the pipeable form as well.
  wrong.pipe(Forecast.backtest(Demand, options))
  // @ts-expect-error Future steps are required.
  model.predict({})
  // @ts-expect-error A naive model cannot serve Holt-Winters.
  LastWeek.Current.of(model)
  const V2 = Forecast.HoltWinters(Demand.id, { ...daily, version: 2, period: 7 })
  // @ts-expect-error Different version of the same model.
  V2.Current.of(model)
  // @ts-expect-error Seasonal models require a period.
  Forecast.HoltWinters("test", { ...daily, version: 1 })
  // @ts-expect-error ARIMA order must have three terms.
  Forecast.Arima("test", { ...daily, version: 1, order: [1, 1] })
  Forecast.Naive("test", {
    version: 1, requires: { day: Schema.Number, title: Schema.String }, time: $ => $.day,
    // @ts-expect-error A title is not a numeric response.
    value: $ => $.title,
  })
}
