# ForecastModel

`@foldy/forecast` · type

Static side of a forecasting class. Use `fit` and `backtest` with a training frame, `Fitted` for persistence and `Current` to provide a model to the application.

```ts
import type { ForecastModel } from "@foldy/forecast"
```

## TypeScript

```ts
interface ForecastModel<I extends string, V extends number, A extends object, K extends Method> extends ModelDefinition<I, V, A, FittedForecast<I, V, K>, ForecastSnapshot<I, V>>, Testable<A> {
    readonly predict: (options: PredictOptions) => Effect.Effect<Frame<Prediction>, StatsError, Current<FittedForecast<I, V, K>>>;
    readonly total: (options: PredictOptions) => Effect.Effect<ForecastTotal, StatsError, Current<FittedForecast<I, V, K>>>;
}
```

```ts
id: I
version: V
Current: Context.Service<Current<FittedForecast<I, V, K>>, FittedForecast<I, V, K>>
Fitted: Schema.Codec<FittedForecast<I, V, K>, {
    readonly format: "foldy/forecast/1";
    readonly id: I;
    readonly version: V;
    readonly step: number;
    readonly bindings: string;
    readonly n: number;
    readonly lastTime: number;
    readonly parameters: Parameters;
    readonly residualStdError: number | null;
}, never, never>
fit: <E, R>(frame: Frame<A, E, R>) => Analysis<FittedForecast<I, V, K>, E, R>
backtest: <E, R>(frame: Frame<A, E, R>, options: BacktestOptions) => Analysis<Backtest, E, R>
```

- [`ForecastModel.id`](/foldy/docs/reference/forecast/ForecastModel/#member-id) — Nonblank model ID, part of the service key and the stored model’s identity.
- [`ForecastModel.version`](/foldy/docs/reference/forecast/ForecastModel/#member-version) — Positive safe integer chosen by the author. Change it when a new formula or unit makes an earlier fit incompatible.
- [`ForecastModel.fit`](/foldy/docs/reference/forecast/ForecastModel/#member-fit) — Each run reads a training frame and returns an independent fit. The caller supplies the source services and `Frame.Executor`. Training can fail with `StatsError`. The result is not installed as `Current` automatically.
- [`ForecastModel.Current`](/foldy/docs/reference/forecast/ForecastModel/#member-Current) — Provide a fit with `Effect.provideService` or a layer. The key depends only on model kind, `id` and `version`. Different formulas or units need distinct ids or versions. A shared key can silently select the wrong fit.
- [`ForecastModel.Fitted`](/foldy/docs/reference/forecast/ForecastModel/#member-Fitted) — Schema codec for saving and restoring a fit. The first access prepares the formula synchronously. Invalid settings can throw here. Use the same declaration to restore the saved data. [Example](/foldy/docs/reference/forecast/Forecast.fit.md)
- [`ForecastModel.predict`](/foldy/docs/reference/forecast/ForecastModel/#member-predict) — Read the fit from `Current`. The Effect returns a local frame of forecasts, one row per lead. Use `Frame.collect` with `Frame.local` to read it.
- [`ForecastModel.total`](/foldy/docs/reference/forecast/ForecastModel/#member-total) — Read the fit from `Current` and estimate the sum over the requested horizon. The Effect returns a `ForecastTotal` directly. No collection is required.
- [`ForecastModel.backtest`](/foldy/docs/reference/forecast/ForecastModel/#member-backtest) — At each cutoff, refit on the training history up to and including the row at `origin`. `initial`, `horizon` and `stride` count observations. Check `Backtest.totalMetrics` when the decision uses a sum. [Example](/foldy/docs/reference/forecast/CheckedPrediction.md)

### Supporting types

```ts
interface Testable<A extends object> {
    readonly backtest: <E, R>(frame: Frame<A, E, R>, options: BacktestOptions) => Analysis<Backtest, E, R>;
}
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Forecast, type ForecastConstructor, type ForecastModel } from "@foldy/forecast"

const daily = Forecast.series({
  requires: { day: Schema.Number, units: Schema.Number },
  time: $ => $.day, value: $ => $.units,
})
const data = Frame.fromRows(
  [2, 4, 3, 5, 4, 6].map((units, i) => ({ day: i + 1, units })),
)

const build: ForecastConstructor<"mean"> = Forecast.Mean
type Row = Frame.Row<typeof data>
const demand: ForecastModel<"lab/Level", 1, Row, "mean"> =
  build("lab/Level", { ...daily, version: 1 })

const read = demand.fit(data).pipe(Effect.provide(Frame.local))
const model = await Effect.runPromise(read)
const forecast = Effect.gen(function* () {
  const next = yield* demand.predict({ horizon: 2 })
  const total = yield* demand.total({ horizon: 2 })
  const rows = yield* Frame.collect(next)
  return [model.parameters.level, rows.map(row => row.prediction), total.prediction]
}).pipe(Effect.provideService(demand.Current, model), Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(forecast)))
```

Expected output

```json
[4,[4,4],8]
```

## Behavior

Use a nonblank id and a positive safe integer `version`. Invalid identity throws `StatsError` at declaration. Invalid model settings can throw when first reading `Fitted` or fail in the Effect returned by `fit` and `backtest`.

Fitting uses the frame executor for the projection and keeps the selected history in memory. `maxRows` has no default cap. Exceeding it gives `Frame.OutputLimitExceeded`. An empty or short history gives `InsufficientData`. Errors and requirements of the source are preserved.

Yield `model.predict({ horizon })` for a local frame, then read it with `Frame.collect` and `Frame.local`. Yield `model.total({ horizon })` for a single sum with its own interval. The static methods on the class also require the class’s `Current` service.

## See also

- [Forecast API](/foldy/docs/forecast-api.md)

[`ModelDefinition`](/foldy/docs/reference/stats/ModelDefinition.md) · [`FittedForecast`](/foldy/docs/reference/forecast/FittedForecast.md) · [`ForecastSnapshot`](/foldy/docs/reference/forecast/ForecastSnapshot.md) · [`Forecast.backtest`](/foldy/docs/reference/forecast/Forecast.backtest.md) · [`Parameters`](/foldy/docs/reference/forecast/Parameters.md) · [`Method`](/foldy/docs/reference/forecast/Method.md) · [`Frame`](/foldy/docs/reference/frame/Frame.md) · [`BacktestOptions`](/foldy/docs/reference/forecast/BacktestOptions.md) · [`Analysis`](/foldy/docs/reference/stats/Analysis.md) · [`Backtest`](/foldy/docs/reference/forecast/Backtest.md) · [`PredictOptions`](/foldy/docs/reference/forecast/PredictOptions.md) · [`Prediction`](/foldy/docs/reference/forecast/Prediction.md) · [`StatsError`](/foldy/docs/reference/stats/StatsError.md) · [`Current`](/foldy/docs/reference/stats/Current.md) · [`ForecastTotal`](/foldy/docs/reference/forecast/ForecastTotal.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/forecast/src/models.ts#L23)
