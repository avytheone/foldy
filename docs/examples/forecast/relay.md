# Repeat the last week

Use twelve weeks of daily sales. The seasonal naive forecast repeats the last seven numbers, including nine copies on Saturday and 38 for the week.

[Setup](/foldy/docs/start.md). Run from the repository root.

```sh
bun packages/forecast/examples/relay.ts
```

[forecast/examples/relay.ts](https://github.com/avytheone/foldy/blob/main/packages/forecast/examples/relay.ts)

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Forecast } from "@foldy/forecast"

// Fictional daily sales of Relay at Side B. Each line starts on Monday.
// The record was in stock throughout. A zero really means no copies sold.
export const weeks = [
  [1, 0, 1, 1, 2, 4, 2],
  [0, 1, 1, 2, 3, 5, 2],
  [1, 1, 2, 1, 2, 6, 3],
  [1, 2, 1, 2, 4, 5, 3],
  [2, 1, 2, 2, 4, 7, 3],
  [1, 2, 3, 2, 5, 6, 4],
  [2, 2, 2, 3, 4, 8, 4],
  [2, 3, 2, 4, 6, 7, 4],
  [3, 2, 4, 3, 6, 9, 5],
  [2, 4, 3, 4, 7, 8, 5],
  [4, 3, 3, 4, 6, 10, 5],
  [3, 4, 4, 5, 7, 9, 6],
]
export const sales = weeks.flat().map((copies, i) => ({ day: i + 1, copies }))
export const history = Frame.fromRows(sales)
export const daily = Forecast.series({
  requires: { day: Schema.Number, copies: Schema.Number },
  time: $ => $.day,
  value: $ => $.copies,
  maxRows: 365,
})

export class LastWeek extends Forecast.SeasonalNaive("side-b/LastWeek", {
  ...daily, version: 1, period: 7,
}) {}

if (import.meta.main) {
  const next = Effect.gen(function*() {
    const model = yield* LastWeek.fit(history)
    return yield* Frame.collect(yield* model.predict({ horizon: 7, confidence: 0.8 }))
  })
  console.table(await Effect.runPromise(next.pipe(Effect.provide(Frame.local))))
}
```

A time series is the same measurement taken at regular intervals. For a first forecast, repeat the latest value. If Mondays look like other Mondays, try repeating last week instead. This simple seasonal forecast gives more elaborate models a result to beat.

[How many copies of Relay?](/foldy/docs/forecast.md)

## API in this code

[`Frame.fromRows`](/foldy/docs/reference/frame/Frame.fromRows.md) · [`Forecast.series`](/foldy/docs/reference/forecast/Forecast.series.md) · [`Forecast.SeasonalNaive`](/foldy/docs/reference/forecast/Forecast.SeasonalNaive.md) · [`Frame.collect`](/foldy/docs/reference/frame/Frame.collect.md) · [`Frame.local`](/foldy/docs/reference/frame/Frame.local.md)
