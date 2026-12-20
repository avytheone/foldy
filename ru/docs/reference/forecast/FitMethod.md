# FitMethod

`@foldy/forecast` · type

Тип двух форм `Forecast.fit`. Параметр `A` задаёт обучающую строку, `M` — конкретный тип обученной модели. Форма для конвейера фиксирует модель, сохраняя ошибки и сервисы поступившего фрейма.

```ts
import type { FitMethod } from "@foldy/forecast"
```

## TypeScript

```ts
interface FitMethod {
    <A extends object, M extends Trained>(model: Trainable<A, M>): <E, R>(frame: Frame<A, E, R>) => Analysis<M, E, R>;
    <A extends object, M extends Trained, E, R>(frame: Frame<A, E, R>, model: Trainable<A, M>): Analysis<M, E, R>;
}
```

### Типы из сигнатуры

```ts
interface Trained extends Estimate {
    readonly n: number;
    readonly lastTime: number;
    readonly step: number;
}
```

```ts
interface Estimate {
    readonly parameters: Parameters;
    readonly residualStdError: number | null;
}
```

```ts
interface Trainable<A extends object, M extends Trained> {
    readonly fit: <E, R>(frame: Frame<A, E, R>) => Analysis<M, E, R>;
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

- [Справочник Forecast](/foldy/ru/docs/forecast-api.md)

[`Forecast.fit`](/foldy/ru/docs/reference/forecast/Forecast.fit.md) · [`ForecastModel`](/foldy/ru/docs/reference/forecast/ForecastModel.md) · [`Analysis`](/foldy/ru/docs/reference/stats/Analysis.md) · [`Parameters`](/foldy/ru/docs/reference/forecast/Parameters.md) · [`Frame`](/foldy/ru/docs/reference/frame/Frame.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/forecast/src/index.ts#L22)
