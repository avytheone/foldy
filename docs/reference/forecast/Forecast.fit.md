# Forecast.fit

`@foldy/forecast` · function

Train an independent forecast from a class declaration. The model fixes the row type and method-specific parameter type. It can predict after the training source has closed.

```ts
import { Forecast } from "@foldy/forecast"
```

```text
Forecast.fit(data, Demand)
data.pipe(Forecast.fit(Demand))
Demand.fit(data)
```

Result `Analysis<M, E, R>`

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

### In a pipe

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Forecast, type ForecastTotal } from "@foldy/forecast"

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
  const model = yield* data.pipe(Forecast.fit(Demand))
  const Json = Schema.fromJsonString(Demand.Fitted)
  const encoded = yield* Schema.encodeEffect(Json)(model)
  const restored = yield* Schema.decodeUnknownEffect(Json)(encoded)
  const total: ForecastTotal = yield* Demand.total({ horizon: 2 }).pipe(
    Effect.provideService(Demand.Current, restored),
  )
  return [restored.parameters.method, total.startTime, total.endTime, total.prediction]
})
const result = await Effect.runPromise(read.pipe(Effect.provide(Frame.local)))
console.log(JSON.stringify(result))
```

### Direct call

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Forecast, type ForecastTotal } from "@foldy/forecast"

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
  const model = yield* Forecast.fit(data, Demand)
  const Json = Schema.fromJsonString(Demand.Fitted)
  const encoded = yield* Schema.encodeEffect(Json)(model)
  const restored = yield* Schema.decodeUnknownEffect(Json)(encoded)
  const total: ForecastTotal = yield* Demand.total({ horizon: 2 }).pipe(
    Effect.provideService(Demand.Current, restored),
  )
  return [restored.parameters.method, total.startTime, total.endTime, total.prediction]
})
const result = await Effect.runPromise(read.pipe(Effect.provide(Frame.local)))
console.log(JSON.stringify(result))
```

### Expected output of either program

```json
["naive",7,8,12]
```

## Behavior

`requires` names decoded columns. Select finite numeric `time` and `value` via field optics or expressions. Training sorts by time and requires unique keys spaced by `step` (positive and finite, default 1). Missing cells, duplicates or gaps give `InvalidObservation`.

Fitting uses the frame executor for the projection and keeps the selected history in memory. `maxRows` has no default cap. Exceeding it gives `Frame.OutputLimitExceeded`. An empty or short history gives `InsufficientData`. Errors and requirements of the source are preserved.

Training leaves `Demand.Current` unchanged. Use `Schema.fromJsonString(Demand.Fitted)` to round-trip trained state. The receiving code needs the matching declaration.

Yield `model.predict({ horizon })` for a local frame, then read it with `Frame.collect` and `Frame.local`. Yield `model.total({ horizon })` for a single sum with its own interval. The static methods on the class also require the class’s `Current` service.

## TypeScript

Overload 1

```ts
<A extends object, M extends Trained>(model: Trainable<A, M>): <E, R>(frame: Frame<A, E, R>) => Analysis<M, E, R>
```

Overload 2

```ts
<A extends object, M extends Trained, E, R>(frame: Frame<A, E, R>, model: Trainable<A, M>): Analysis<M, E, R>
```

### Supporting types

```ts
interface Trained extends Estimate {
    readonly n: number;
    readonly lastTime: number;
    readonly step: number;
}
```

```ts
interface Estimate {
    readonly parameters: Parameters;
    readonly residualStdError: number | null;
}
```

```ts
interface Trainable<A extends object, M extends Trained> {
    readonly fit: <E, R>(frame: Frame<A, E, R>) => Analysis<M, E, R>;
}
```

## See also

- [How many copies of Relay?](/foldy/docs/forecast.md)

- [Stop the series at day 70](/foldy/docs/examples/forecast/week-11.md)
- [Find a weekly pattern in forecast errors](/foldy/docs/examples/forecast/changes.md)

[`FitMethod`](/foldy/docs/reference/forecast/FitMethod.md) · [`ForecastModel`](/foldy/docs/reference/forecast/ForecastModel.md) · [`FittedForecast`](/foldy/docs/reference/forecast/FittedForecast.md) · [`ForecastSnapshot`](/foldy/docs/reference/forecast/ForecastSnapshot.md) · [`Analysis`](/foldy/docs/reference/stats/Analysis.md) · [`Parameters`](/foldy/docs/reference/forecast/Parameters.md) · [`Frame`](/foldy/docs/reference/frame/Frame.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/forecast/src/index.ts#L27)
