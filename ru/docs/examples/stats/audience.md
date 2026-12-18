# Что случилось на премьере?

С учётом премьеры, когда кончились пластинки, корреляция Пирсона между прослушиваниями и продажами падает с 0,87 до 0,16. Сравните ранговые оценки.

[Подготовка](/foldy/ru/docs/start.md). Запустите из корня репозитория.

```sh
bun packages/stats/examples/audience.ts
```

При копировании программы добавьте в тот же каталог следующие файлы.

- [pilot.ts](/foldy/ru/docs/examples/stats/pilot.md)

[stats/examples/audience.ts](https://github.com/avytheone/foldy/blob/main/packages/stats/examples/audience.ts)

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats } from "@foldy/stats"
import { pilot, regular } from "./pilot.ts"

// Report the launch separately because available stock capped sales at four.
export const audience = (includeLaunch: boolean) => Frame.withMaterialized(
  includeLaunch ? pilot : regular,
  snapshot => Effect.gen(function*() {
    const compare = (method: "pearson" | "spearman" | "kendall") =>
      Stats.correlation(snapshot, { x: $ => $.plays, y: $ => $.booth, method })
    const pearson = yield* compare("pearson")
    const spearman = yield* compare("spearman")
    const kendall = yield* compare("kendall")
    const matrix = yield* Stats.correlationMatrix(snapshot, {
      columns: $ => ({ visitors: $.visitors, plays: $.plays, sales: $.booth }),
    })
    return {
      n: pearson.n,
      r: pearson.coefficient, rho: spearman.coefficient, tau: kendall.coefficient,
      matrix: matrix.values,
    }
  }),
)

if (import.meta.main) {
  const reports = Effect.all({ regular: audience(false), all: audience(true) })
  console.log(await Effect.runPromise(reports.pipe(Effect.provide(Frame.local))))
}
```

Корреляция показывает, как две величины меняются вместе. Измерьте обе на одних и тех же объектах и посмотрите на пары. Сильная связь подскажет, где искать дальше. У обоих изменений может оказаться общая причина.

[Прослушивания и продажи](/foldy/ru/docs/correlation.md)

## API в коде

[`Frame.withMaterialized`](/foldy/ru/docs/reference/frame/Frame.withMaterialized.md) · [`Stats.correlation`](/foldy/ru/docs/reference/stats/Stats.correlation.md) · [`Stats.correlationMatrix`](/foldy/ru/docs/reference/stats/Stats.correlationMatrix.md) · [`Frame.local`](/foldy/ru/docs/reference/frame/Frame.local.md)
