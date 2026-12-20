# OlsOptions

`@foldy/stats` · type

Задайте числовой отклик и набор признаков. При интерпретации коэффициентов и применении модели сохраняйте единицы измерения признаков.

```ts
import type { OlsOptions } from "@foldy/stats"
```

## TypeScript

```ts
interface OlsOptions<A extends object, K extends string> extends ModelOptions<A, K> {
    readonly response: Selector<A, number>;
    readonly covariance?: "classical" | "HC3";
}
```

```ts
predictors: NumericColumns<A, K>
intercept?: boolean
confidence?: number
missing?: "fail" | "drop"
maxRows?: number
```

- [`OlsOptions.missing`](/foldy/ru/docs/reference/stats/OlsOptions/#member-missing) — По умолчанию до проверки остальных полей исключаются строки с `null` или `undefined` в выбранных столбцах. В режиме `fail` пропуск даёт ошибку. В оставшихся строках `NaN` и бесконечность дают `InvalidObservation`. По умолчанию `"drop"`.
- [`OlsOptions.maxRows`](/foldy/ru/docs/reference/stats/OlsOptions/#member-maxRows) — Неотрицательное безопасное целое. Ограничивает число входных строк до удаления пропусков. Без параметра лимита нет. Превышение даёт `Frame.OutputLimitExceeded`.
- [`OlsOptions.predictors`](/foldy/ru/docs/reference/stats/OlsOptions/#member-predictors) — Задайте имя каждому числовому предиктору. Сохраняйте эти имена при расчёте прогнозов.
- [`OlsOptions.intercept`](/foldy/ru/docs/reference/stats/OlsOptions/#member-intercept) — При `false` свободный член равен нулю. Тогда при нулевых признаках МНК предсказывает 0, логистическая регрессия — вероятность 0,5, пуассоновская — число, равное экспозиции (без неё 1). По умолчанию `true`.
- [`OlsOptions.confidence`](/foldy/ru/docs/reference/stats/OlsOptions/#member-confidence) — Уровень доверия строго между 0 и 1. По умолчанию `0.95`.
- [`OlsOptions.response`](/foldy/ru/docs/reference/stats/OlsOptions/#member-response) — Числовой отклик для каждой строки обучения.
- [`OlsOptions.covariance`](/foldy/ru/docs/reference/stats/OlsOptions/#member-covariance) — Вариант `HC3` учитывает неодинаковую дисперсию ошибок. Он меняет стандартные ошибки и сохраняет сами оценки коэффициентов. По умолчанию `"classical"`.

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type OlsFit, type OlsOptions } from "@foldy/stats"

const data = Frame.fromRows([
  { x: 1, y: 3 }, { x: 2, y: 4 },
  { x: 3, y: 6 }, { x: 4, y: 9 },
])
type Row = Frame.Row<typeof data>
const options: OlsOptions<Row, "size"> = { response: $ => $.y, predictors: $ => ({ size: $.x }) }
const read = data.pipe(
  Stats.ols(options),
  Effect.provide(Frame.local),
)
const result: OlsFit<Row, "size"> = await Effect.runPromise(read)
console.log(JSON.stringify(Number(result.coefficients.size.estimate.toFixed(2))))
```

Результат

```json
2
```

## Поведение

Задайте хотя бы один именованный признак и отклик. По умолчанию свободный член включён, доверительный уровень равен 0,95. Полных строк нужно больше, чем коэффициентов с учётом свободного члена. Линейно зависимые признаки дают `SingularDesign`. Недостаток строк даёт `InsufficientData`.

По умолчанию `covariance` равна `"classical"`. Вариант `"HC3"` даёт стандартные ошибки, устойчивые к неодинаковой дисперсии остатков. Точечные оценки сохраняются, вывод меняется. При рычаге наблюдения, близком к 1, HC3 может быть неопределена.

## См. также

- [Прогноз продаж](/foldy/ru/docs/regression.md)

[`Stats.ols`](/foldy/ru/docs/reference/stats/Stats.ols.md) · [`ModelOptions`](/foldy/ru/docs/reference/stats/adapter/ModelOptions.md) · [`OlsFields`](/foldy/ru/docs/reference/stats/adapter/OlsFields.md) · [`Selector`](/foldy/ru/docs/reference/stats/Selector.md) · [`NumericColumns`](/foldy/ru/docs/reference/stats/NumericColumns.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/regression.ts#L14)
