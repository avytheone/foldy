# SeasonalOptions

`@foldy/forecast` · type

`period` counts observations per cycle, independently of the time unit. Use an integer from 2 to 4,294,967,295. For a weekly cycle on a daily grid set 7. A missing day breaks the grid.

```ts
import type { SeasonalOptions } from "@foldy/forecast"
```

## TypeScript

```ts
interface SeasonalOptions {
    readonly period: number;
}
```

- [`SeasonalOptions.period`](/foldy/docs/reference/forecast/SeasonalOptions/#member-period) — Observations per complete seasonal cycle. An integer from 2 to 4,294,967,295.

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Forecast, type SeasonalOptions } from "@foldy/forecast"

const daily = Forecast.series({
  requires: { day: Schema.Number, units: Schema.Number },
  time: $ => $.day, value: $ => $.units,
})
const data = Frame.fromRows(
  [2, 4, 3, 5, 4, 6].map((units, i) => ({ day: i + 1, units })),
)
const tuning = { period: 2 } satisfies SeasonalOptions
class Demand extends Forecast.SeasonalNaive("lab/Demand", {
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
[4,6]
```

## See also

- [How many copies of Relay?](/foldy/docs/forecast.md)

[`Forecast.SeasonalNaive`](/foldy/docs/reference/forecast/Forecast.SeasonalNaive.md) · [`Forecast.HoltWinters`](/foldy/docs/reference/forecast/Forecast.HoltWinters.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/forecast/src/options.ts#L63)
