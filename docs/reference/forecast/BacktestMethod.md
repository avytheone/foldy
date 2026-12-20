# BacktestMethod

`@foldy/forecast` · type

Type of `Forecast.backtest`. Bind the declaration and evaluation settings in a pipe, or pass the frame first. Both forms return an Effect that preserves the source’s errors and requirements.

```ts
import type { BacktestMethod } from "@foldy/forecast"
```

## TypeScript

```ts
interface BacktestMethod {
    <A extends object>(model: Testable<A>, options: BacktestOptions): <E, R>(frame: Frame<A, E, R>) => Analysis<Backtest, E, R>;
    <A extends object, E, R>(frame: Frame<A, E, R>, model: Testable<A>, options: BacktestOptions): Analysis<Backtest, E, R>;
}
```

### Supporting types

```ts
interface Testable<A extends object> {
    readonly backtest: <E, R>(frame: Frame<A, E, R>, options: BacktestOptions) => Analysis<Backtest, E, R>;
}
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Forecast, type FitMethod, type BacktestMethod } from "@foldy/forecast"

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

function evaluate(engine: { fit: FitMethod; backtest: BacktestMethod }) {
  return Effect.gen(function* () {
    const score = yield* engine.backtest(data, Demand, { initial: 3, horizon: 2 })
    const model = yield* engine.fit(data, Demand)
    const total = yield* model.total({ horizon: 2 })
    return { previousErrors: score.totalMetrics.n, next: total.prediction }
  })
}
const task = evaluate(Forecast).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(task)))
```

Expected output

```json
{"previousErrors":2,"next":12}
```

## See also

- [Evaluate a forecast against a baseline](/foldy/docs/evaluate-forecast.md)

[`Forecast.backtest`](/foldy/docs/reference/forecast/Forecast.backtest.md) · [`BacktestOptions`](/foldy/docs/reference/forecast/BacktestOptions.md) · [`Backtest`](/foldy/docs/reference/forecast/Backtest.md) · [`Frame`](/foldy/docs/reference/frame/Frame.md) · [`Analysis`](/foldy/docs/reference/stats/Analysis.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/forecast/src/backtest.ts#L57)
