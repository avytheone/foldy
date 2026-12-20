# ArimaOptions

`@foldy/forecast` · type

In `order: [p, d, q]` use nonnegative integers with `p + q <= 12` and `d` in {0, 1, 2}. A constant on the differenced scale defaults to true for d = 0 and false otherwise. It is forbidden with d = 2.

```ts
import type { ArimaOptions } from "@foldy/forecast"
```

## TypeScript

```ts
interface ArimaOptions {
    readonly order: readonly [
        p: number,
        d: 0 | 1 | 2,
        q: number
    ];
    readonly constant?: boolean;
}
```

- [`ArimaOptions.order`](/foldy/docs/reference/forecast/ArimaOptions/#member-order) — Use integer orders [p, d, q]. The autoregressive and moving-average orders are nonnegative with `p + q <= 12`. Difference zero, one or two times.
- [`ArimaOptions.constant`](/foldy/docs/reference/forecast/ArimaOptions/#member-constant) — Defaults to true at d = 0. At d = 1 opt in for drift. At d = 2 a constant is invalid.

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Forecast, type ArimaOptions } from "@foldy/forecast"

const daily = Forecast.series({
  requires: { day: Schema.Number, units: Schema.Number },
  time: $ => $.day, value: $ => $.units,
})
const data = Frame.fromRows(
  [2, 4, 3, 5, 4, 6].map((units, i) => ({ day: i + 1, units })),
)
const tuning = { order: [0, 1, 0], constant: true } satisfies ArimaOptions
class Demand extends Forecast.Arima("lab/Demand", {
  ...daily, version: 1, ...tuning,
}) {}

const read = Effect.gen(function* () {
  const model = yield* Demand.fit(data)
  const future = yield* model.predict({ horizon: 2 })
  const rows = yield* Frame.collect(future)
  return rows.map(row => Number(row.prediction.toFixed(2)))
})
const result = await Effect.runPromise(read.pipe(Effect.provide(Frame.local)))
console.log(JSON.stringify(result))
```

Expected output

```json
[6.8,7.6]
```

## Behavior

Train on at least `d + 2*p + q + Number(constant) + 1` rows. The model conditions on initial observations, then estimates by conditional least squares. The MA terms are added. Order selection is manual and the search can find a local optimum.

## See also

- [How autoregression uses the past](/foldy/docs/arima.md)

[`Forecast.Arima`](/foldy/docs/reference/forecast/Forecast.Arima.md) · [`Forecast.Drift`](/foldy/docs/reference/forecast/Forecast.Drift.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/forecast/src/options.ts#L71)
