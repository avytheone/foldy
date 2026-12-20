# HoltOptions

`@foldy/forecast` · type

`alpha` updates level, `beta` updates slope. `damping` defaults to 1 and must lie in (0, 1]. Set it below 1 to reduce the contribution of the trend at longer horizons.

```ts
import type { HoltOptions } from "@foldy/forecast"
```

## TypeScript

```ts
interface HoltOptions extends SesOptions {
    readonly beta?: number;
    readonly damping?: number;
}
```

```ts
alpha?: number
```

- [`HoltOptions.alpha`](/foldy/docs/reference/forecast/HoltOptions/#member-alpha) — Level weight in [0, 1]. Omit to estimate it from one-step errors.
- [`HoltOptions.beta`](/foldy/docs/reference/forecast/HoltOptions/#member-beta) — Trend weight β* in [0, 1]. The update adds `alpha * beta * error` to the damped slope. Omit for automatic selection.
- [`HoltOptions.damping`](/foldy/docs/reference/forecast/HoltOptions/#member-damping) — Trend multiplier in (0, 1]. Values below one gradually reduce the effect of trend. Default `1`.

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Forecast, type HoltOptions } from "@foldy/forecast"

const daily = Forecast.series({
  requires: { day: Schema.Number, units: Schema.Number },
  time: $ => $.day, value: $ => $.units,
})
const data = Frame.fromRows(
  [2, 4, 3, 5, 4, 6].map((units, i) => ({ day: i + 1, units })),
)
const tuning = { alpha: 0.5, beta: 0.5 } satisfies HoltOptions
class Demand extends Forecast.Holt("lab/Demand", {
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
[6.37,6.91]
```

## Behavior

Weights lie in [0, 1]. Omitted weights are chosen by a deterministic local search minimizing squared one-step errors after initialization. The intervals treat estimated parameters as fixed. Evaluate your choice on later observations.

## See also

- [Why Saturday stands out](/foldy/docs/smoothing.md)

[`Forecast.Holt`](/foldy/docs/reference/forecast/Forecast.Holt.md) · [`SesOptions`](/foldy/docs/reference/forecast/SesOptions.md) · [`HoltWintersOptions`](/foldy/docs/reference/forecast/HoltWintersOptions.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/forecast/src/options.ts#L57)
