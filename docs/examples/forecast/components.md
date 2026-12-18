# Explain the Saturday peak

Holt–Winters adds a 3.58-copy Saturday effect to the level and six days of growth. Saturday’s forecast comes to 9.55 copies.

[Setup](/foldy/docs/start.md). Run from the repository root.

```sh
bun packages/forecast/examples/components.ts
```

When copying this program, include these files in the same folder.

- [relay.ts](/foldy/docs/examples/forecast/relay.md)

[forecast/examples/components.ts](https://github.com/avytheone/foldy/blob/main/packages/forecast/examples/components.ts)

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Forecast } from "@foldy/forecast"
import { daily, history } from "./relay.ts"

export class Demand extends Forecast.HoltWinters("side-b/Demand", {
  ...daily, version: 1, period: 7,
}) {}

// Demand continues the trend without damping. Its first stored seasonal
// effect belongs to the next day after training, here a Monday.
export const components = Effect.gen(function*() {
  const model = yield* Demand.fit(history)
  const { level, slope, season } = model.parameters
  const days = yield* Frame.collect(yield* model.predict({ horizon: 7 }))
  return days.map(({ time, horizon, prediction }) => ({
    time, horizon, level, trend: slope * horizon,
    weekday: season[horizon - 1]!, prediction,
  }))
})

if (import.meta.main) console.table(await Effect.runPromise(components.pipe(Effect.provide(Frame.local))))
```

A trend is a persistent rise or fall. Seasonality is a pattern that repeats on a schedule. Holt’s method follows the level and trend. Holt–Winters adds a separate adjustment for each point in the cycle. You need repeated cycles to learn those adjustments.

[Why Saturday stands out](/foldy/docs/smoothing.md)

## API in this code

[`Forecast.HoltWinters`](/foldy/docs/reference/forecast/Forecast.HoltWinters.md) · [`Frame.collect`](/foldy/docs/reference/frame/Frame.collect.md) · [`Frame.local`](/foldy/docs/reference/frame/Frame.local.md)
