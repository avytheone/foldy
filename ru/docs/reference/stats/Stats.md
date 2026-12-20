# Stats

`@foldy/stats` · namespace

Функции для анализа фрейма, проверки гипотез и подбора статистических моделей. Начните с измеряемой величины и единицы наблюдения.

```ts
import { Stats } from "@foldy/stats"
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type Column, type Statistic, type Description, type DescribeOptions } from "@foldy/stats"

const Row = Schema.Struct({ x: Schema.Number })
const field = Frame.field(Row, "x")
const value: Column<typeof Row.Type, number> = field
const engine: Stats.Engine<"describe"> = Stats
const data = Frame.fromRows([{ x: 1 }, { x: 3 }])
const describe: Statistic<{ value: "number" }, DescribeOptions, Description> =
  engine.describe
const read = describe(data, { value }).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify((await Effect.runPromise(read)).mean))
```

Результат

```json
2
```

## Поведение

Большинство расчётов возвращают Effect типа `Analysis`. Метод `Stats.histogram` строит групповое выражение. Функции `Stats.Ols`, `Stats.Glm` и `Stats.Pca` объявляют классы моделей. Применение готовой модели через `Stats.predict` или `Stats.project` даёт ленивый фрейм.

При анализе выбранные столбцы собираются в памяти. Предел `maxRows` действует до удаления неполных строк. По умолчанию `missing: "drop"` исключает строку целиком за один пропуск. Для ошибки `InvalidObservation` выберите `"fail"`. Подробности в `SampleOptions` и `Analysis`.

## TypeScript

[`Stats.describe`](/foldy/ru/docs/reference/stats/Stats.describe.md) · [`Stats.empirical`](/foldy/ru/docs/reference/stats/Stats.empirical.md) · [`Stats.fitDistribution`](/foldy/ru/docs/reference/stats/Stats.fitDistribution.md) · [`Stats.correlation`](/foldy/ru/docs/reference/stats/Stats.correlation.md) · [`Stats.correlationMatrix`](/foldy/ru/docs/reference/stats/Stats.correlationMatrix.md) · [`Stats.covarianceMatrix`](/foldy/ru/docs/reference/stats/Stats.covarianceMatrix.md) · [`Stats.tTest`](/foldy/ru/docs/reference/stats/Stats.tTest.md) · [`Stats.pairedTTest`](/foldy/ru/docs/reference/stats/Stats.pairedTTest.md) · [`Stats.independentTTest`](/foldy/ru/docs/reference/stats/Stats.independentTTest.md) · [`Stats.binomialTest`](/foldy/ru/docs/reference/stats/Stats.binomialTest.md) · [`Stats.chiSquareTest`](/foldy/ru/docs/reference/stats/Stats.chiSquareTest.md) · [`Stats.fisherExact`](/foldy/ru/docs/reference/stats/Stats.fisherExact.md) · [`Stats.mannWhitney`](/foldy/ru/docs/reference/stats/Stats.mannWhitney.md) · [`Stats.wilcoxon`](/foldy/ru/docs/reference/stats/Stats.wilcoxon.md) · [`Stats.anova`](/foldy/ru/docs/reference/stats/Stats.anova.md) · [`Stats.kruskalWallis`](/foldy/ru/docs/reference/stats/Stats.kruskalWallis.md) · [`Stats.jarqueBera`](/foldy/ru/docs/reference/stats/Stats.jarqueBera.md) · [`Stats.kolmogorovSmirnov`](/foldy/ru/docs/reference/stats/Stats.kolmogorovSmirnov.md) · [`Stats.autocorrelation`](/foldy/ru/docs/reference/stats/Stats.autocorrelation.md) · [`Stats.adjustPValues`](/foldy/ru/docs/reference/stats/Stats.adjustPValues.md) · [`Stats.Ols`](/foldy/ru/docs/reference/stats/Stats.Ols-model.md) · [`Stats.Glm`](/foldy/ru/docs/reference/stats/Stats.Glm-model.md) · [`Stats.Pca`](/foldy/ru/docs/reference/stats/Stats.Pca-model.md) · [`Stats.fit`](/foldy/ru/docs/reference/stats/Stats.fit.md) · [`Stats.ols`](/foldy/ru/docs/reference/stats/Stats.ols.md) · [`Stats.olsInfluence`](/foldy/ru/docs/reference/stats/Stats.olsInfluence.md) · [`Stats.glm`](/foldy/ru/docs/reference/stats/Stats.glm.md) · [`Stats.contrast`](/foldy/ru/docs/reference/stats/Stats.contrast.md) · [`Stats.wald`](/foldy/ru/docs/reference/stats/Stats.wald.md) · [`Stats.estimate`](/foldy/ru/docs/reference/stats/Stats.estimate.md) · [`Stats.predict`](/foldy/ru/docs/reference/stats/Stats.predict.md) · [`Stats.histogram`](/foldy/ru/docs/reference/stats/Stats.histogram.md) · [`Stats.bootstrapMean`](/foldy/ru/docs/reference/stats/Stats.bootstrapMean.md) · [`Stats.pca`](/foldy/ru/docs/reference/stats/Stats.pca.md) · [`Stats.project`](/foldy/ru/docs/reference/stats/Stats.project.md) · [`Stats.Engine`](/foldy/ru/docs/reference/stats/Stats.Engine.md)

## См. также

- [Справочник по статистике](/foldy/ru/docs/stats-api.md)

[`Stats.describe`](/foldy/ru/docs/reference/stats/Stats.describe.md) · [`Stats.tTest`](/foldy/ru/docs/reference/stats/Stats.tTest.md) · [`Stats.Ols`](/foldy/ru/docs/reference/stats/Stats.Ols-model.md) · [`Distribution`](/foldy/ru/docs/reference/stats/Distribution.md) · [`Forecast`](/foldy/ru/docs/reference/forecast/Forecast.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/index.ts#L43)
