# Пересмотреть объём заказа

Для 30 посетителей модель Пуассона даёт среднее около восьми. Чтобы запаса хватало в 90% смен, заказ вырастает с девяти копий до двенадцати.

[Подготовка](/foldy/ru/docs/start.md). Запустите из корня репозитория.

```sh
bun packages/stats/examples/count-forecast.ts
```

При копировании программы добавьте в тот же каталог следующие файлы.

- [pilot.ts](/foldy/ru/docs/examples/stats/pilot.md)
- [stock-risk.ts](/foldy/ru/docs/examples/stats/stock-risk.md)

[stats/examples/count-forecast.ts](https://github.com/avytheone/foldy/blob/main/packages/stats/examples/count-forecast.ts)

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Stats } from "@foldy/stats"
import { regular } from "./pilot.ts"
import { risk } from "./stock-risk.ts"

// All shifts have equal duration. The fitted rate is an expected count per shift.
class Orders extends Stats.Glm("side-b/Orders", {
  version: 1,
  requires: { visitors: Schema.Number },
  trainOnly: { booth: Schema.Number },
  family: "poisson",
  response: $ => $.booth,
  predictors: $ => ({ visitors: $.visitors }),
}) {}

export const orders = Orders.fit(regular)

if (import.meta.main) {
  const report = Effect.gen(function*() {
    const baseline = yield* Stats.fitDistribution(regular, { family: "poisson", value: $ => $.booth })
    const fit = yield* orders
    const expected = yield* Stats.estimate(fit, { predictors: { visitors: 30 } })
    return {
      expected: expected.estimate, meanInterval: expected.confidenceInterval,
      deviance: fit.deviance, df: fit.dfResidual,
      fixedRate: yield* risk(6, 8),
      pooledRate: yield* risk(baseline.parameters.rate, 8),
      fittedRate: yield* risk(expected.estimate, 8),
    }
  })
  console.log(await Effect.runPromise(report.pipe(Effect.provide(Frame.local))))
}
```

Когда результат — количество событий, пуассоновская регрессия оценивает, сколько их ожидать при заданных условиях. Записывайте вместе условия и число событий, включая нули. Для ответа «да» или «нет» в одной попытке нужна модель вероятности.

[Количество и вероятность](/foldy/ru/docs/generalized-models.md)

## API в коде

[`Stats.Glm`](/foldy/ru/docs/reference/stats/Stats.Glm-model.md) · [`Stats.fitDistribution`](/foldy/ru/docs/reference/stats/Stats.fitDistribution.md) · [`Stats.estimate`](/foldy/ru/docs/reference/stats/Stats.estimate.md) · [`Frame.local`](/foldy/ru/docs/reference/frame/Frame.local.md)
