# Stop the series at day 70

Reuse field optics for the selection, sales summary and forecast. With 70 days of history the model predicts 33 copies for days 71–77.

[Setup](/foldy/docs/start.md). Run from the repository root.

```sh
bun packages/forecast/examples/week-11.ts
```

When copying this program, include these files in the same folder.

- [relay.ts](/foldy/docs/examples/forecast/relay.md)

[forecast/examples/week-11.ts](https://github.com/avytheone/foldy/blob/main/packages/forecast/examples/week-11.ts)

```ts
import { Forecast } from "@foldy/forecast"
import { Frame } from "@foldy/frame"
import { Selection } from "@foldy/frame/selection"
import { Stats } from "@foldy/stats"
import { Effect, Schema } from "effect"
import { history } from "./relay.ts"

const Sale = Schema.Struct({ day: Schema.Int, copies: Schema.Int }).pipe(Selection.withOptics)
export const daily = Forecast.series({
  requires: Sale.fields,
  time: Sale.optic("day"),
  value: Sale.optic($ => $.copies),
})

// Sunday close. Keep all days through week 10, including days with zero sales.
const { time, value } = daily
export const through = (day: number) => Selection.where(time.when(t => t.lte(day))).select(time, value)
export const volume = Stats.describe(value)
export class Weekly extends Forecast.SeasonalNaive("side-b/Weekly", { ...daily, version: 1, period: 7 }) {}

export const week11 = Frame.withMaterialized(history.pipe(Frame.select(through(70))), sample =>
  Effect.gen(function*() {
    const { n, mean } = yield* sample.pipe(volume)
    const model = yield* sample.pipe(Forecast.fit(Weekly))
    const week = yield* model.total({ horizon: 7 })
    return { n, mean, from: week.startTime, to: week.endTime, expected: week.prediction }
  }),
)

if (import.meta.main) console.log(await Effect.runPromise(week11.pipe(Effect.provide(Frame.local))))
```

A time series is the same measurement taken at regular intervals. For a first forecast, repeat the latest value. If Mondays look like other Mondays, try repeating last week instead. This simple seasonal forecast gives more elaborate models a result to beat.

[How many copies of Relay?](/foldy/docs/forecast.md)

## API in this code

[`Selection.withOptics`](/foldy/docs/reference/frame/selection/Selection.withOptics.md) · [`Forecast.series`](/foldy/docs/reference/forecast/Forecast.series.md) · [`Selection.where`](/foldy/docs/reference/frame/selection/Selection.where.md) · [`field.when`](/foldy/docs/reference/frame/field.when.md) · [`expr.lte`](/foldy/docs/reference/frame/expr.lte.md) · [`condition.select`](/foldy/docs/reference/frame/selection/condition.select.md) · [`Stats.describe`](/foldy/docs/reference/stats/Stats.describe.md) · [`Forecast.SeasonalNaive`](/foldy/docs/reference/forecast/Forecast.SeasonalNaive.md) · [`Frame.withMaterialized`](/foldy/docs/reference/frame/Frame.withMaterialized.md) · [`Frame.select`](/foldy/docs/reference/frame/Frame.select.md) · [`Forecast.fit`](/foldy/docs/reference/forecast/Forecast.fit.md) · [`Frame.local`](/foldy/docs/reference/frame/Frame.local.md)
