# Подготовиться к 30 посетителям

Прогноз среднего равен 8,34 продажи. Интервал для одной смены гораздо шире. Примените обученную модель к обеим строкам нового расписания.

[Подготовка](/foldy/ru/docs/start.md). Запустите из корня репозитория.

```sh
bun packages/stats/examples/forecast.ts
```

При копировании программы добавьте в тот же каталог следующие файлы.

- [pilot.ts](/foldy/ru/docs/examples/stats/pilot.md)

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

Доверительный интервал для среднего показывает неопределённость средней оценки для многих похожих случаев. Прогнозный интервал нужен для одного нового случая. Обычно он шире, ведь даже при одинаковых условиях отдельные результаты различаются.

[Прогноз продаж](/foldy/ru/docs/regression.md)

## API в коде

[`Stats.Ols`](/foldy/ru/docs/reference/stats/Stats.Ols-model.md) · [`Stats.estimate`](/foldy/ru/docs/reference/stats/Stats.estimate.md) · [`Frame.fromRows`](/foldy/ru/docs/reference/frame/Frame.fromRows.md) · [`Frame.select`](/foldy/ru/docs/reference/frame/Frame.select.md) · [`Frame.collect`](/foldy/ru/docs/reference/frame/Frame.collect.md) · [`Frame.local`](/foldy/ru/docs/reference/frame/Frame.local.md)
