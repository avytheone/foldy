# Кабина на месте полки

В 12 парах смен кабина приносила в среднем две дополнительные продажи. У вечера премьеры нет пары. Сравните разброс разностей по группам.

[Подготовка](/foldy/ru/docs/start.md). Запустите из корня репозитория.

```sh
bun packages/stats/examples/pilot.ts
```

[stats/examples/pilot.ts](https://github.com/avytheone/foldy/blob/main/packages/stats/examples/pilot.ts)

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats } from "@foldy/stats"

// Side B randomized the booth to one of two matched shifts each week.
// Visitors and plays are measured during the booth shift only.
export const shifts = [
  { week: 1, visitors: 18, plays: 3, plain: 3, booth: 2 },
  { week: 2, visitors: 32, plays: 9, plain: 7, booth: 10 },
  { week: 3, visitors: 28, plays: 7, plain: 5, booth: 9 },
  { week: 4, visitors: 40, plays: 11, plain: 9, booth: 9 },
  { week: 5, visitors: 22, plays: 5, plain: 4, booth: 6 },
  { week: 6, visitors: 42, plays: 13, plain: 8, booth: 13 },
  { week: 7, visitors: 29, plays: 7, plain: 7, booth: 8 },
  { week: 8, visitors: 25, plays: 6, plain: 6, booth: 7 },
  { week: 9, visitors: 45, plays: 14, plain: 9, booth: 13 },
  { week: 10, visitors: 21, plays: 4, plain: 4, booth: 7 },
  { week: 11, visitors: 34, plays: 10, plain: 10, booth: 8 },
  { week: 12, visitors: 27, plays: 6, plain: 5, booth: 9 },
  // A separate launch night sold all four available copies. No matching shift.
  { week: 13, visitors: 60, plays: 24, plain: null, booth: 4 },
]

export const pilot = Frame.fromRows(shifts)
export const regular = pilot.pipe(Frame.where($ => $.week.lt(13)))

export const overview = Frame.withMaterialized(pilot, snapshot => Effect.all({
  gain: Stats.describe(snapshot, { value: $ => $.booth.sub($.plain), maxRows: 13 }),
  byTraffic: snapshot.pipe(
    Frame.groupBy($ => ({ busy: $.visitors.gte(30) })),
    Frame.summarize($ => ({
      pairs: Frame.countWhere($.plain.isNotNull()),
      gain: Frame.mean($.booth.sub($.plain)),
      spread: Frame.stdDev($.booth.sub($.plain)),
    })),
    Frame.collect,
  ),
}))

if (import.meta.main) {
  const { gain, byTraffic } = await Effect.runPromise(overview.pipe(Effect.provide(Frame.local)))
  console.log(gain)
  console.table(byTraffic)
}
```

Выборка — это наблюдения, по которым вы отвечаете на вопрос. Для начала посчитайте, сколько их. Сравните среднее с медианой, значением в середине упорядоченного списка. Если они далеко друг от друга, поищите необычные наблюдения.

[Статистика в Side B](/foldy/ru/docs/stats.md)

## API в коде

[`Frame.fromRows`](/foldy/ru/docs/reference/frame/Frame.fromRows.md) · [`Frame.where`](/foldy/ru/docs/reference/frame/Frame.where.md) · [`expr.lt`](/foldy/ru/docs/reference/frame/expr.lt.md) · [`Frame.withMaterialized`](/foldy/ru/docs/reference/frame/Frame.withMaterialized.md) · [`Stats.describe`](/foldy/ru/docs/reference/stats/Stats.describe.md) · [`expr.sub`](/foldy/ru/docs/reference/frame/expr.sub.md) · [`Frame.groupBy`](/foldy/ru/docs/reference/frame/Frame.groupBy.md) · [`expr.gte`](/foldy/ru/docs/reference/frame/expr.gte.md) · [`Frame.summarize`](/foldy/ru/docs/reference/frame/Frame.summarize.md) · [`Frame.countWhere`](/foldy/ru/docs/reference/frame/Frame.countWhere.md) · [`expr.isNotNull`](/foldy/ru/docs/reference/frame/expr.isNotNull.md) · [`Frame.mean`](/foldy/ru/docs/reference/frame/Frame.mean.md) · [`Frame.stdDev`](/foldy/ru/docs/reference/frame/Frame.stdDev.md) · [`Frame.collect`](/foldy/ru/docs/reference/frame/Frame.collect.md) · [`Frame.local`](/foldy/ru/docs/reference/frame/Frame.local.md)
