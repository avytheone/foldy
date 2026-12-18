# Повторить семь воскресных заказов

Сравните девять моделей на неделях с 5-й по 11-ю. На 12-ю неделю ARIMA предсказала 35,80 копии, магазин продал 38. Дневная MAE Хольта — Уинтерса равна 0,31.

[Подготовка](/foldy/ru/docs/start.md). Запустите из корня репозитория.

```sh
bun packages/forecast/examples/backtest.ts
```

При копировании программы добавьте в тот же каталог следующие файлы.

- [relay.ts](/foldy/ru/docs/examples/forecast/relay.md)
- [components.ts](/foldy/ru/docs/examples/forecast/components.md)
- [changes.ts](/foldy/ru/docs/examples/forecast/changes.md)

[forecast/examples/backtest.ts](https://github.com/avytheone/foldy/blob/main/packages/forecast/examples/backtest.ts)

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Forecast } from "@foldy/forecast"
import { Changes } from "./changes.ts"
import { Demand } from "./components.ts"
import { daily, history, LastWeek } from "./relay.ts"

export const candidates = {
  mean: Forecast.Mean("side-b/Mean", { ...daily, version: 1 }),
  naive: Forecast.Naive("side-b/Yesterday", { ...daily, version: 1 }),
  drift: Forecast.Drift("side-b/Drift", { ...daily, version: 1 }),
  movingAverage: Forecast.MovingAverage("side-b/Average", { ...daily, version: 1, window: 7 }),
  seasonalNaive: LastWeek,
  ses: Forecast.Ses("side-b/Level", { ...daily, version: 1 }),
  holt: Forecast.Holt("side-b/Trend", { ...daily, version: 1, damping: 0.95 }),
  holtWinters: Demand,
  arima: Changes,
}

// At each Sunday close, forecast Monday through Sunday. Reserve week 12
// for a check after choosing a model on weeks 5–11.
export const schedule = { initial: 28, horizon: 7, stride: 7, scalePeriod: 7, confidence: 0.8 }
export const compare = Frame.withMaterialized(history.pipe(Frame.limit(77)), snapshot =>
  Effect.forEach(Object.entries(candidates), ([name, model]) => Effect.gen(function*() {
    const { metrics, totalMetrics } = yield* snapshot.pipe(Forecast.backtest(model, schedule))
    return { name, weeklyMae: totalMetrics.mae, ...metrics }
  })),
)

// Fix both choices on weeks 5–11 before opening the final week.
const holdout = { ...schedule, initial: 77 }
export const lastCheck = Frame.withMaterialized(history, snapshot => Effect.all({
  weekly: Forecast.backtest(snapshot, Changes, holdout),
  daily: Forecast.backtest(snapshot, Demand, holdout),
}))

if (import.meta.main) {
  const run = Effect.gen(function*() {
    const ranking = yield* compare
    const { weekly, daily } = yield* lastCheck
    return {
      ranking: ranking.sort((a, b) => a.weeklyMae - b.weeklyMae),
      order: yield* Frame.collect(weekly.totals),
      daily: daily.metrics,
    }
  })
  const { ranking, order, daily } = await Effect.runPromise(run.pipe(Effect.provide(Frame.local)))
  console.table(ranking)
  console.table(order)
  console.log("Week 12 daily errors", daily)
}
```

Проверка на истории, или бэктест, воспроизводит прошлые решения. Скройте будущее, обучите модель на ранних наблюдениях и спрогнозируйте следующий период. Откройте факт и повторите с другой даты. Сравнивайте методы на одних датах и с одинаковым горизонтом прогноза.

[Семь воскресных заказов](/foldy/ru/docs/backtesting.md)

## API в коде

[`Forecast.Mean`](/foldy/ru/docs/reference/forecast/Forecast.Mean.md) · [`Forecast.Naive`](/foldy/ru/docs/reference/forecast/Forecast.Naive.md) · [`Forecast.Drift`](/foldy/ru/docs/reference/forecast/Forecast.Drift.md) · [`Forecast.MovingAverage`](/foldy/ru/docs/reference/forecast/Forecast.MovingAverage.md) · [`Forecast.Ses`](/foldy/ru/docs/reference/forecast/Forecast.Ses.md) · [`Forecast.Holt`](/foldy/ru/docs/reference/forecast/Forecast.Holt.md) · [`Frame.withMaterialized`](/foldy/ru/docs/reference/frame/Frame.withMaterialized.md) · [`Frame.limit`](/foldy/ru/docs/reference/frame/Frame.limit.md) · [`Forecast.backtest`](/foldy/ru/docs/reference/forecast/Forecast.backtest.md) · [`Frame.collect`](/foldy/ru/docs/reference/frame/Frame.collect.md) · [`Frame.local`](/foldy/ru/docs/reference/frame/Frame.local.md)
