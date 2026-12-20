# ForecastConstructor

`@foldy/forecast` · type

Function returning a class for a specific forecasting method `K`. `I` and `V` retain literal identity. The schema map `C` determines the required training row.

```ts
import type { ForecastConstructor } from "@foldy/forecast"
```

## TypeScript

```ts
interface ForecastConstructor<K extends Method> {
    <const I extends string, const V extends number, const C extends ColumnSchemas>(id: I, options: SeriesInput<C> & Methods[K] & {
        readonly version: V;
    }): ForecastModel<I, V, RequiredColumns<C>, K>;
}
```

### Supporting types

```ts
interface Methods {
    mean: {};
    naive: {};
    drift: {};
    movingAverage: {
        readonly window: number;
    };
    seasonalNaive: SeasonalOptions;
    ses: SesOptions;
    holt: HoltOptions;
    holtWinters: HoltWintersOptions;
    arima: ArimaOptions;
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

`requires` names decoded columns. Select finite numeric `time` and `value` via field optics or expressions. Training sorts by time and requires unique keys spaced by `step` (positive and finite, default 1). Missing cells, duplicates or gaps give `InvalidObservation`.

## See also

- [Forecast API](/foldy/docs/forecast-api.md)

[`ForecastModel`](/foldy/docs/reference/forecast/ForecastModel.md) · [`Forecast.series`](/foldy/docs/reference/forecast/Forecast.series.md) · [`Method`](/foldy/docs/reference/forecast/Method.md) · [`ColumnSchemas`](/foldy/docs/reference/frame/adapter/ColumnSchemas.md) · [`SeriesInput`](/foldy/docs/reference/forecast/SeriesInput.md) · [`SeasonalOptions`](/foldy/docs/reference/forecast/SeasonalOptions.md) · [`SesOptions`](/foldy/docs/reference/forecast/SesOptions.md) · [`HoltOptions`](/foldy/docs/reference/forecast/HoltOptions.md) · [`HoltWintersOptions`](/foldy/docs/reference/forecast/HoltWintersOptions.md) · [`ArimaOptions`](/foldy/docs/reference/forecast/ArimaOptions.md) · [`RequiredColumns`](/foldy/docs/reference/frame/adapter/RequiredColumns.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/forecast/src/models.ts#L29)
