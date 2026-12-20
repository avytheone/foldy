# ModelOptions

`@foldy/stats/adapter` · type

Общие настройки регрессии. Поле `predictors` задаёт именованные числовые выражения. По умолчанию включён свободный член, доверительный уровень равен 0,95. Пропуски и лимит входа настраиваются через `SampleOptions`.

```ts
import type { ModelOptions } from "@foldy/stats/adapter"
```

## TypeScript

```ts
interface ModelOptions<A extends object, K extends string> extends SampleOptions {
    readonly predictors: NumericColumns<A, K>;
    readonly intercept?: boolean;
    readonly confidence?: number;
}
```

```ts
missing?: "fail" | "drop"
maxRows?: number
```

- [`ModelOptions.missing`](/foldy/ru/docs/reference/stats/adapter/ModelOptions/#member-missing) — По умолчанию до проверки остальных полей исключаются строки с `null` или `undefined` в выбранных столбцах. В режиме `fail` пропуск даёт ошибку. В оставшихся строках `NaN` и бесконечность дают `InvalidObservation`. По умолчанию `"drop"`.
- [`ModelOptions.maxRows`](/foldy/ru/docs/reference/stats/adapter/ModelOptions/#member-maxRows) — Неотрицательное безопасное целое. Ограничивает число входных строк до удаления пропусков. Без параметра лимита нет. Превышение даёт `Frame.OutputLimitExceeded`.
- [`ModelOptions.predictors`](/foldy/ru/docs/reference/stats/adapter/ModelOptions/#member-predictors) — Задайте имя каждому числовому предиктору. Сохраняйте эти имена при расчёте прогнозов.
- [`ModelOptions.intercept`](/foldy/ru/docs/reference/stats/adapter/ModelOptions/#member-intercept) — При `false` свободный член равен нулю. Тогда при нулевых признаках МНК предсказывает 0, логистическая регрессия — вероятность 0,5, пуассоновская — число, равное экспозиции (без неё 1). По умолчанию `true`.
- [`ModelOptions.confidence`](/foldy/ru/docs/reference/stats/adapter/ModelOptions/#member-confidence) — Уровень доверия строго между 0 и 1. По умолчанию `0.95`.

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type RegressionFit, type Coefficient } from "@foldy/stats"
import type { ModelOptions } from "@foldy/stats/adapter"

const data = Frame.fromRows([
  { x: 1, y: 3 }, { x: 2, y: 4 },
  { x: 3, y: 6 }, { x: 4, y: 9 },
])
type Row = Frame.Row<typeof data>
const common: ModelOptions<Row, "size"> = { predictors: $ => ({ size: $.x }) }
const slope = (fit: RegressionFit<Row, "size">): Coefficient =>
  fit.coefficients.size

const read = Effect.gen(function* () {
  const fit = yield* Stats.ols(data, { ...common, response: $ => $.y })
  const count = yield* Stats.glm(data, {
    ...common, family: "poisson", response: $ => $.y,
  })
  return [fit, count].map(model => slope(model).estimate.toFixed(2))
})
console.log(JSON.stringify(await Effect.runPromise(read.pipe(
  Effect.provide(Frame.local),
))))
```

Результат

```json
["2.00","0.38"]
```

## См. также

- [Прогноз продаж](/foldy/ru/docs/regression.md)

[`Stats.ols`](/foldy/ru/docs/reference/stats/Stats.ols.md) · [`Stats.glm`](/foldy/ru/docs/reference/stats/Stats.glm.md) · [`SampleOptions`](/foldy/ru/docs/reference/stats/SampleOptions.md) · [`NumericColumns`](/foldy/ru/docs/reference/stats/NumericColumns.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/internal/design.ts#L11)
