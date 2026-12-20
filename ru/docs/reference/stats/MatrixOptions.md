# MatrixOptions

`@foldy/stats` · type

Верните из `columns` непустую запись именованных числовых выражений. Перегрузки методов принимают и словарь совместимых полей. По умолчанию пропуск в одном выбранном столбце исключает строку из всей матрицы.

```ts
import type { MatrixOptions } from "@foldy/stats"
```

## TypeScript

```ts
interface MatrixOptions<A extends object, K extends string> extends SampleOptions {
    readonly columns: NumericColumns<A, K>;
}
```

```ts
missing?: "fail" | "drop"
maxRows?: number
```

- [`MatrixOptions.missing`](/foldy/ru/docs/reference/stats/MatrixOptions/#member-missing) — По умолчанию до проверки остальных полей исключаются строки с `null` или `undefined` в выбранных столбцах. В режиме `fail` пропуск даёт ошибку. В оставшихся строках `NaN` и бесконечность дают `InvalidObservation`. По умолчанию `"drop"`.
- [`MatrixOptions.maxRows`](/foldy/ru/docs/reference/stats/MatrixOptions/#member-maxRows) — Неотрицательное безопасное целое. Ограничивает число входных строк до удаления пропусков. Без параметра лимита нет. Превышение даёт `Frame.OutputLimitExceeded`.
- [`MatrixOptions.columns`](/foldy/ru/docs/reference/stats/MatrixOptions/#member-columns) — Выберите и назовите числовые переменные. Все ячейки используют один и тот же набор полных строк.

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type WithFields, type MatrixOptions, type Columns } from "@foldy/stats"

const Row = Schema.Struct({ width: Schema.Number, height: Schema.Number })
type Row = typeof Row.Type
const columns: Columns<Row, "x" | "y"> = {
  x: Frame.field(Row, "width"), y: Frame.field(Row, "height"),
}
const options: WithFields<MatrixOptions<Row, "x" | "y">> = { columns }
const input = Frame.fromRows([{ width: 2, height: 3 }, { width: 4, height: 9 }])
const read = Stats.covarianceMatrix(input, options).pipe(Effect.provide(Frame.local))
const result = await Effect.runPromise(read)
console.log(JSON.stringify(result.values.x.y))
```

Результат

```json
6
```

## См. также

- [Прослушивания и продажи](/foldy/ru/docs/correlation.md)

[`Stats.correlationMatrix`](/foldy/ru/docs/reference/stats/Stats.correlationMatrix.md) · [`Stats.covarianceMatrix`](/foldy/ru/docs/reference/stats/Stats.covarianceMatrix.md) · [`NumericColumns`](/foldy/ru/docs/reference/stats/NumericColumns.md) · [`WithFields`](/foldy/ru/docs/reference/stats/WithFields.md) · [`SampleOptions`](/foldy/ru/docs/reference/stats/SampleOptions.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/correlation.ts#L110)
