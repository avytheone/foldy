# Method

`@foldy/forecast` · type

The method tags used in fitted parameters, such as `"naive"` or `"holtWinters"`. Use these lower-case initial names to narrow parameters and the capitalized constructors to declare models.

```ts
import type { Method } from "@foldy/forecast"
```

## TypeScript

```ts
type Method = keyof Methods;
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
import { Forecast, type ForecastSnapshot, type Parameters, type Method } from "@foldy/forecast"

const daily = Forecast.series({
  requires: { day: Schema.Number, units: Schema.Number },
  time: $ => $.day, value: $ => $.units,
})
const data = Frame.fromRows(
  [2, 4, 3, 5, 4, 6].map((units, i) => ({ day: i + 1, units })),
)
class Demand extends Forecast.Naive("lab/Demand", {
  ...daily, version: 1,
}) {}

const read = Effect.gen(function* () {
  const model = yield* Demand.fit(data)
  const saved: ForecastSnapshot<"lab/Demand", 1> =
    yield* Schema.encodeEffect(Demand.Fitted)(model)
  const inspect = (params: Parameters) => {
    const method: Method = params.method
    return [method, params.method === "naive" ? params.last : null]
  }
  return [saved.format, saved.version, inspect(saved.parameters)]
})
const result = await Effect.runPromise(read.pipe(Effect.provide(Frame.local)))
console.log(JSON.stringify(result))
```

Expected output

```json
["foldy/forecast/1",1,["naive",6]]
```

## See also

- [Forecast API](/foldy/docs/forecast-api.md)

[`Forecast`](/foldy/docs/reference/forecast/Forecast.md) · [`Parameters`](/foldy/docs/reference/forecast/Parameters.md) · [`ForecastConstructor`](/foldy/docs/reference/forecast/ForecastConstructor.md) · [`SeasonalOptions`](/foldy/docs/reference/forecast/SeasonalOptions.md) · [`SesOptions`](/foldy/docs/reference/forecast/SesOptions.md) · [`HoltOptions`](/foldy/docs/reference/forecast/HoltOptions.md) · [`HoltWintersOptions`](/foldy/docs/reference/forecast/HoltWintersOptions.md) · [`ArimaOptions`](/foldy/docs/reference/forecast/ArimaOptions.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/forecast/src/options.ts#L90)
