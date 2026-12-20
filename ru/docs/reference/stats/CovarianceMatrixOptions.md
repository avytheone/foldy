# CovarianceMatrixOptions

`@foldy/stats` · type

Задаёт общую нормировку для всех ковариаций и дисперсий матрицы.

```ts
import type { CovarianceMatrixOptions } from "@foldy/stats"
```

## TypeScript

```ts
interface CovarianceMatrixOptions<A extends object, K extends string> extends MatrixOptions<A, K> {
    readonly ddof?: number;
}
```

```ts
columns: NumericColumns<A, K>
missing?: "fail" | "drop"
maxRows?: number
```

- [`CovarianceMatrixOptions.ddof`](/foldy/ru/docs/reference/stats/CovarianceMatrixOptions/#member-ddof) — Знаменатель равен `n - ddof`. Укажите неотрицательное безопасное целое. Если полных строк меньше `ddof + 1`, возникает `InsufficientData`. По умолчанию `1`.
- [`CovarianceMatrixOptions.missing`](/foldy/ru/docs/reference/stats/CovarianceMatrixOptions/#member-missing) — По умолчанию до проверки остальных полей исключаются строки с `null` или `undefined` в выбранных столбцах. В режиме `fail` пропуск даёт ошибку. В оставшихся строках `NaN` и бесконечность дают `InvalidObservation`. По умолчанию `"drop"`.
- [`CovarianceMatrixOptions.maxRows`](/foldy/ru/docs/reference/stats/CovarianceMatrixOptions/#member-maxRows) — Неотрицательное безопасное целое. Ограничивает число входных строк до удаления пропусков. Без параметра лимита нет. Превышение даёт `Frame.OutputLimitExceeded`.
- [`CovarianceMatrixOptions.columns`](/foldy/ru/docs/reference/stats/CovarianceMatrixOptions/#member-columns) — Выберите и назовите числовые переменные. Все ячейки используют один и тот же набор полных строк.

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type CovarianceMatrixOptions, type NumericColumns } from "@foldy/stats"

const data = Frame.fromRows([{ x: 1, y: 6 }, { x: 2, y: 4 }, { x: 3, y: 2 }])
type Row = Frame.Row<typeof data>
const columns: NumericColumns<Row, "a" | "b"> = $ => ({ a: $.x, b: $.y })
const options: CovarianceMatrixOptions<Row, "a" | "b"> = { columns, ddof: 1 }
const read = data.pipe(
  Stats.covarianceMatrix(options),
  Effect.provide(Frame.local),
)
const result = await Effect.runPromise(read)
console.log(JSON.stringify(result.values.a.b))
```

Результат

```json
-2
```

## Поведение

Параметр `ddof` — неотрицательное безопасное целое. Делитель равен `n - ddof`. Для выборочной оценки оставьте единицу по умолчанию. Чтобы описать всю наблюдаемую совокупность, задайте ноль.

## См. также

- [Прослушивания и продажи](/foldy/ru/docs/correlation.md)

[`Stats.covarianceMatrix`](/foldy/ru/docs/reference/stats/Stats.covarianceMatrix.md) · [`MatrixOptions`](/foldy/ru/docs/reference/stats/MatrixOptions.md) · [`NumericColumns`](/foldy/ru/docs/reference/stats/NumericColumns.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/correlation.ts#L116)
