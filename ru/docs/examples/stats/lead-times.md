# Посчитать долгие доставки

Медиана равна семи дням. Две из четырёх доставок с известным сроком заняли хотя бы десять дней.

[Подготовка](/foldy/ru/docs/start.md). Запустите из корня репозитория.

```sh
bun packages/stats/examples/lead-times.ts
```

[stats/examples/lead-times.ts](https://github.com/avytheone/foldy/blob/main/packages/stats/examples/lead-times.ts)

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats } from "@foldy/stats"

const deliveries = Frame.fromRows([
  { days: 2 }, { days: 4 }, { days: null }, { days: 10 }, { days: 20 },
])

const report = deliveries.pipe(
  Frame.summarize($ => ({
    measured: Frame.countWhere($.days.isNotNull()),
    median: Frame.quantile($.days, 0.5, { method: "linear" }),
    p90: Frame.quantile($.days, 0.9, { method: "linear" }),
    bins: Stats.histogram($.days, { breaks: [3, 7, 10], closed: "left", tails: "keep" }),
  })),
  Frame.collect,
)

console.log(JSON.stringify(await Effect.runPromise(report.pipe(Effect.provide(Frame.local)))))
```

Гистограмма показывает, где сосредоточены наблюдения. Возьмите отдельные замеры, разделите шкалу на интервалы и посчитайте, сколько значений попало в каждый. Так можно заметить группу медленных запросов за вполне обычным средним.

[Гистограммы, бутстреп и PCA](/foldy/ru/docs/resampling.md)

## API в коде

[`Frame.fromRows`](/foldy/ru/docs/reference/frame/Frame.fromRows.md) · [`Frame.summarize`](/foldy/ru/docs/reference/frame/Frame.summarize.md) · [`Frame.countWhere`](/foldy/ru/docs/reference/frame/Frame.countWhere.md) · [`expr.isNotNull`](/foldy/ru/docs/reference/frame/expr.isNotNull.md) · [`Frame.quantile`](/foldy/ru/docs/reference/frame/Frame.quantile.md) · [`Stats.histogram`](/foldy/ru/docs/reference/stats/Stats.histogram.md) · [`Frame.collect`](/foldy/ru/docs/reference/frame/Frame.collect.md) · [`Frame.local`](/foldy/ru/docs/reference/frame/Frame.local.md)
