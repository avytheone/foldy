# Plan for 30 visitors

The fitted mean is 8.34 sales. The interval for one shift is much wider. Score both rows of a new schedule with the fitted model.

[Setup](/foldy/docs/start.md). Run from the repository root.

```sh
bun packages/stats/examples/forecast.ts
```

When copying this program, include these files in the same folder.

- [pilot.ts](/foldy/docs/examples/stats/pilot.md)

[stats/examples/forecast.ts](https://github.com/avytheone/foldy/blob/main/packages/stats/examples/forecast.ts)

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Stats } from "@foldy/stats"
import { regular } from "./pilot.ts"

// Before a shift we have a traffic forecast. Plays are only known afterwards.
class ShiftSales extends Stats.Ols("side-b/ShiftSales", {
  version: 1,
  requires: { visitors: Schema.Number },
  trainOnly: { booth: Schema.Number },
  as: "sales",
  response: $ => $.booth,
  predictors: $ => ({ visitors: $.visitors }),
}) {}

export const forecast = ShiftSales.fit(regular)

if (import.meta.main) {
  const report = Effect.gen(function*() {
    const fit = yield* forecast
    const predictors = { visitors: 30 }
    const mean = yield* Stats.estimate(fit, { predictors })
    const next = yield* Stats.estimate(fit, { predictors, interval: "prediction" })
    const schedule = Frame.fromRows([{ slot: "early", visitors: 25 }, { slot: "late", visitors: 40 }])
    const plan = schedule.pipe(
      fit.predict,
      Frame.select($ => ({ slot: $.slot, sales: $.sales })),
    )
    return { slope: fit.coefficients.visitors, rSquared: fit.rSquared, mean, next, schedule: yield* Frame.collect(plan) }
  })
  console.log(await Effect.runPromise(report.pipe(Effect.provide(Frame.local))))
}
```

A confidence interval for the mean describes uncertainty about the average of many similar cases. A prediction interval is for a single new case. It is usually wider because even under identical conditions individual results vary.

[Forecasting sales](/foldy/docs/regression.md)

## API in this code

[`Stats.Ols`](/foldy/docs/reference/stats/Stats.Ols-model.md) · [`Stats.estimate`](/foldy/docs/reference/stats/Stats.estimate.md) · [`Frame.fromRows`](/foldy/docs/reference/frame/Frame.fromRows.md) · [`Frame.select`](/foldy/docs/reference/frame/Frame.select.md) · [`Frame.collect`](/foldy/docs/reference/frame/Frame.collect.md) · [`Frame.local`](/foldy/docs/reference/frame/Frame.local.md)
