# HoltWintersOptions

`@foldy/forecast` · type

Provide a cycle length and optional seasonal weight `gamma`. Keep `alpha + gamma <= 1`. Exceeding this bound yields `InvalidArgument`.

```ts
import type { HoltWintersOptions } from "@foldy/forecast"
```

## TypeScript

```ts
interface HoltWintersOptions extends HoltOptions, SeasonalOptions {
    readonly gamma?: number;
}
```

```ts
beta?: number
damping?: number
alpha?: number
period: number
```

- [`HoltWintersOptions.alpha`](/foldy/docs/reference/forecast/HoltWintersOptions/#member-alpha) — Level weight in [0, 1]. Omit to estimate it from one-step errors.
- [`HoltWintersOptions.beta`](/foldy/docs/reference/forecast/HoltWintersOptions/#member-beta) — Trend weight β* in [0, 1]. The update adds `alpha * beta * error` to the damped slope. Omit for automatic selection.
- [`HoltWintersOptions.damping`](/foldy/docs/reference/forecast/HoltWintersOptions/#member-damping) — Trend multiplier in (0, 1]. Values below one gradually reduce the effect of trend. Default `1`.
- [`HoltWintersOptions.period`](/foldy/docs/reference/forecast/HoltWintersOptions/#member-period) — Observations per complete seasonal cycle. An integer from 2 to 4,294,967,295.
- [`HoltWintersOptions.gamma`](/foldy/docs/reference/forecast/HoltWintersOptions/#member-gamma) — Seasonal weight. Choose a value from 0 to `1 - alpha` or omit it for automatic selection.

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Forecast, type HoltWintersOptions } from "@foldy/forecast"

const daily = Forecast.series({
  requires: { day: Schema.Number, units: Schema.Number },
  time: $ => $.day, value: $ => $.units,
})
const data = Frame.fromRows(
  [2, 4, 3, 5, 4, 6].map((units, i) => ({ day: i + 1, units })),
)
const tuning = { period: 2, alpha: 0.4, beta: 0.1, gamma: 0.2 } satisfies HoltWintersOptions
class Demand extends Forecast.HoltWinters("lab/Demand", {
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
[5,7]
```

## Behavior

`period` counts observations per cycle, independently of the time unit. Use an integer from 2 to 4,294,967,295. For a weekly cycle on a daily grid set 7. A missing day breaks the grid.

`alpha` updates level, `beta` updates slope. `damping` defaults to 1 and must lie in (0, 1]. Set it below 1 to reduce the contribution of the trend at longer horizons.

Weights lie in [0, 1]. Omitted weights are chosen by a deterministic local search minimizing squared one-step errors after initialization. The intervals treat estimated parameters as fixed. Evaluate your choice on later observations.

## See also

- [Why Saturday stands out](/foldy/docs/smoothing.md)

[`Forecast.HoltWinters`](/foldy/docs/reference/forecast/Forecast.HoltWinters.md) · [`HoltOptions`](/foldy/docs/reference/forecast/HoltOptions.md) · [`SeasonalOptions`](/foldy/docs/reference/forecast/SeasonalOptions.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/forecast/src/options.ts#L67)
