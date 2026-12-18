# Можно ли положиться на акцию?

Средняя дневная доля равна 3/14. Выбор целых недель с возвращением показывает, насколько важна единственная акция.

[Подготовка](/foldy/ru/docs/start.md). Запустите из корня репозитория.

```sh
bun packages/stats/examples/weekly-interval.ts
```

[stats/examples/weekly-interval.ts](https://github.com/avytheone/foldy/blob/main/packages/stats/examples/weekly-interval.ts)

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats } from "@foldy/stats"

// One row per trading day. The promotion in week 12 ran for three days.
const days = Array.from({ length: 12 }, (_, i) => ({ week: i + 1, bulkShare: i === 11 ? 1 : 0 }))
days.push({ week: 12, bulkShare: 1 }, { week: 12, bulkShare: 1 })

const report = Frame.fromRows(days).pipe(Stats.bootstrapMean({
  value: $ => $.bulkShare,
  clusterBy: $ => $.week,
  maxRows: 14,
  resamples: 5000,
  random: { seed: 64723 },
  interval: { confidence: 0.95 },
}))
const interval = await Effect.runPromise(report.pipe(Effect.provide(Frame.local)))

const target = 0.1
const decision = interval.lower > target ? "above-target" : interval.upper <= target ? "within-target" : "inconclusive"
console.log({ ...interval, decision })
```

Бутстреп помогает понять, насколько точна оценка по одной выборке. Случайно выберите столько же наблюдений из исходной выборки, разрешив повторы. Посчитайте среднее и повторите опыт много раз. Если средние сильно расходятся, опираться на одно число рискованно.

[Гистограммы, бутстреп и PCA](/foldy/ru/docs/resampling.md)

## API в коде

[`Frame.fromRows`](/foldy/ru/docs/reference/frame/Frame.fromRows.md) · [`Stats.bootstrapMean`](/foldy/ru/docs/reference/stats/Stats.bootstrapMean.md) · [`Frame.local`](/foldy/ru/docs/reference/frame/Frame.local.md)
