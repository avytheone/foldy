# BacktestMethod

`@foldy/forecast` · type

Тип `Forecast.backtest`. Зафиксируйте объявление и параметры оценки в конвейере или передайте фрейм первым аргументом. Обе формы дают Effect с ошибками и требованиями источника.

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

### Типы из сигнатуры

```ts
interface Testable<A extends object> {
    readonly backtest: <E, R>(frame: Frame<A, E, R>, options: BacktestOptions) => Analysis<Backtest, E, R>;
}
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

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

Результат

```json
{"previousErrors":2,"next":12}
```

## См. также

- [Сравнить прогноз с простым правилом](/foldy/ru/docs/evaluate-forecast.md)

[`Forecast.backtest`](/foldy/ru/docs/reference/forecast/Forecast.backtest.md) · [`BacktestOptions`](/foldy/ru/docs/reference/forecast/BacktestOptions.md) · [`Backtest`](/foldy/ru/docs/reference/forecast/Backtest.md) · [`Frame`](/foldy/ru/docs/reference/frame/Frame.md) · [`Analysis`](/foldy/ru/docs/reference/stats/Analysis.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/forecast/src/backtest.ts#L57)
