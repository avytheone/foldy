# Окупается ли кабина?

В 95%-й интервал для прибавки продаж от 0,59 до 3,41 не входит ноль, зато попадают две копии, которые продавала старая полка.

[Подготовка](/foldy/ru/docs/start.md). Запустите из корня репозитория.

```sh
bun packages/stats/examples/paired-sales.ts
```

При копировании программы добавьте в тот же каталог следующие файлы.

- [pilot.ts](/foldy/ru/docs/examples/stats/pilot.md)

[stats/examples/paired-sales.ts](https://github.com/avytheone/foldy/blob/main/packages/stats/examples/paired-sales.ts)

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats } from "@foldy/stats"
import { pilot } from "./pilot.ts"

// The shelf displaced by the booth used to sell two copies per shift.
export const pairedSales = (target: number) => pilot.pipe(Stats.pairedTTest({
  x: $ => $.booth, y: $ => $.plain, nullValue: target,
}))

if (import.meta.main) {
  const report = Frame.withMaterialized(pilot, snapshot => Effect.all({
    improvement: Stats.pairedTTest(snapshot, { x: $ => $.booth, y: $ => $.plain }),
    breakEven: Stats.pairedTTest(snapshot, { x: $ => $.booth, y: $ => $.plain, nullValue: 2, alternative: "greater" }),
    signedRanks: Stats.wilcoxon(snapshot, { x: $ => $.booth, y: $ => $.plain }),
  }))
  const { improvement, breakEven, signedRanks } = await Effect.runPromise(report.pipe(Effect.provide(Frame.local)))
  console.log({
    pairs: improvement.n, dropped: improvement.dropped, extraCopies: improvement.estimate,
    interval: improvement.confidenceInterval, pAgainstZero: improvement.pValue,
    pAboveTwo: breakEven.pValue, signedRankP: signedRanks.pValue,
  })
}
```

Парный t-тест помогает проверить, достаточно ли велик средний выигрыш. Запустите две версии на одних и тех же входных данных. Для каждой независимой пары запишите разницу. До подсчёта решите, какой выигрыш оправдает переход.

[Достаточен ли прирост?](/foldy/ru/docs/mean-tests.md)

## API в коде

[`Stats.pairedTTest`](/foldy/ru/docs/reference/stats/Stats.pairedTTest.md) · [`Frame.withMaterialized`](/foldy/ru/docs/reference/frame/Frame.withMaterialized.md) · [`Stats.wilcoxon`](/foldy/ru/docs/reference/stats/Stats.wilcoxon.md) · [`Frame.local`](/foldy/ru/docs/reference/frame/Frame.local.md)
