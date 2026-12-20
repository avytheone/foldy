# CorrelationMatrixOptions

`@foldy/stats` · type

Применяет один метод расчёта корреляции ко всем выбранным парам. В каждой ячейке коэффициент или `null`.

```ts
import type { CorrelationMatrixOptions } from "@foldy/stats"
```

## TypeScript

```ts
interface CorrelationMatrixOptions<A extends object, K extends string> extends MatrixOptions<A, K> {
    readonly method?: CorrelationMethod;
}
```

```ts
columns: NumericColumns<A, K>
missing?: "fail" | "drop"
maxRows?: number
```

- [`CorrelationMatrixOptions.method`](/foldy/ru/docs/reference/stats/CorrelationMatrixOptions/#member-method) — Пирсон для линейной связи, Спирмен для средних рангов или τ-b Кендалла для сопоставления пар. По умолчанию `"pearson"`.
- [`CorrelationMatrixOptions.missing`](/foldy/ru/docs/reference/stats/CorrelationMatrixOptions/#member-missing) — По умолчанию до проверки остальных полей исключаются строки с `null` или `undefined` в выбранных столбцах. В режиме `fail` пропуск даёт ошибку. В оставшихся строках `NaN` и бесконечность дают `InvalidObservation`. По умолчанию `"drop"`.
- [`CorrelationMatrixOptions.maxRows`](/foldy/ru/docs/reference/stats/CorrelationMatrixOptions/#member-maxRows) — Неотрицательное безопасное целое. Ограничивает число входных строк до удаления пропусков. Без параметра лимита нет. Превышение даёт `Frame.OutputLimitExceeded`.
- [`CorrelationMatrixOptions.columns`](/foldy/ru/docs/reference/stats/CorrelationMatrixOptions/#member-columns) — Выберите и назовите числовые переменные. Все ячейки используют один и тот же набор полных строк.

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type Matrix, type CorrelationMatrixOptions } from "@foldy/stats"

const data = Frame.fromRows([{ x: 1, y: 6 }, { x: 2, y: 4 }, { x: 3, y: 2 }])
const options: CorrelationMatrixOptions<Frame.Row<typeof data>, "a" | "b"> = {
  columns: $ => ({ a: $.x, b: $.y }),
}
const read = data.pipe(
  Stats.correlationMatrix(options),
  Effect.provide(Frame.local),
)
const result: Matrix<"a" | "b", number | null> = await Effect.runPromise(read)
console.log(JSON.stringify(result.values.a.b))
```

Результат

```json
-1
```

## Поведение

Коэффициент Пирсона по умолчанию измеряет линейную связь. Для Спирмена совпадающим значениям присваивают средние ранги. Коэффициент τ-b Кендалла сопоставляет согласованные и несогласованные пары с поправкой на совпадения.

## См. также

- [Прослушивания и продажи](/foldy/ru/docs/correlation.md)

[`Stats.correlationMatrix`](/foldy/ru/docs/reference/stats/Stats.correlationMatrix.md) · [`MatrixOptions`](/foldy/ru/docs/reference/stats/MatrixOptions.md) · [`CorrelationMethod`](/foldy/ru/docs/reference/stats/CorrelationMethod.md) · [`NumericColumns`](/foldy/ru/docs/reference/stats/NumericColumns.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/correlation.ts#L113)
