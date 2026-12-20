# ForecastSnapshot

`@foldy/forecast` · type

Encoded `foldy/forecast/1` state for a particular id and version. The class’s `Fitted` codec checks step, bindings, method compatibility, array dimensions and numeric constraints. A bad encoding can fail with `SchemaError`.

```ts
import type { ForecastSnapshot } from "@foldy/forecast"
```

## TypeScript

```ts
type ForecastSnapshot<I extends string, V extends number> = {
    readonly format: "foldy/forecast/1";
    readonly id: I;
    readonly version: V;
    readonly step: number;
    readonly bindings: string;
    readonly n: number;
    readonly lastTime: number;
    readonly parameters: Parameters;
    readonly residualStdError: number | null;
}
```

- [`ForecastSnapshot.format`](/foldy/docs/reference/forecast/ForecastSnapshot/#member-format) — Wire format `foldy/forecast/1`. Its version is independent of your model version.
- [`ForecastSnapshot.id`](/foldy/docs/reference/forecast/ForecastSnapshot/#member-id) — Nonblank model ID, part of the service key and the stored model’s identity.
- [`ForecastSnapshot.version`](/foldy/docs/reference/forecast/ForecastSnapshot/#member-version) — Positive safe integer chosen by the author. Change it when a new formula or unit makes an earlier fit incompatible.
- [`ForecastSnapshot.bindings`](/foldy/docs/reference/forecast/ForecastSnapshot/#member-bindings) — Fingerprint of the input names, time and value expressions and method settings. The codec requires a matching fingerprint and checks `step` separately.
- [`ForecastSnapshot.n`](/foldy/docs/reference/forecast/ForecastSnapshot/#member-n) — Length of the history passed to this fit. `Forecast.MovingAverage` uses only the last `parameters.window` rows to estimate its level and scale.
- [`ForecastSnapshot.lastTime`](/foldy/docs/reference/forecast/ForecastSnapshot/#member-lastTime) — Time key of the final training row. The first forecast is one step later.
- [`ForecastSnapshot.step`](/foldy/docs/reference/forecast/ForecastSnapshot/#member-step) — Spacing of consecutive numeric time keys. Use the same units to label predictions.
- [`ForecastSnapshot.parameters`](/foldy/docs/reference/forecast/ForecastSnapshot/#member-parameters) — Method-specific state needed to continue the series. Narrow on `parameters.method` before reading a level, a cycle or ARIMA history.
- [`ForecastSnapshot.residualStdError`](/foldy/docs/reference/forecast/ForecastSnapshot/#member-residualStdError) — Estimated scale of the training errors. With no residual degrees of freedom it is `null`. A point forecast is still possible.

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

## Behavior

The snapshot can contain recent observations. Treat it as data. The compatibility check cannot verify where it came from. Bump the version if units or interpretation change.

## See also

- [Forecast API](/foldy/docs/forecast-api.md)

[`Forecast.fit`](/foldy/docs/reference/forecast/Forecast.fit.md) · [`Parameters`](/foldy/docs/reference/forecast/Parameters.md) · [`FittedForecast`](/foldy/docs/reference/forecast/FittedForecast.md) · [`ForecastModel`](/foldy/docs/reference/forecast/ForecastModel.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/forecast/src/internal/snapshot.ts#L16)
