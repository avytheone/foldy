# NumericColumns

`@foldy/stats` · type

Проекция выражений числовых столбцов. Параметр `K` сохраняет литеральные имена для дальнейшего обращения.

```ts
import type { NumericColumns } from "@foldy/stats"
```

## TypeScript

```ts
type NumericColumns<A extends object, K extends string> = (fields: Frame.Fields<A>) => Readonly<Record<K, Frame.Expr<number | null | undefined>>>;
```

### Другие пути импорта

- `import type { NumericColumns } from "@foldy/stats/adapter"` · `NumericColumns`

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

## См. также

- [Справочник по статистике](/foldy/ru/docs/stats-api.md)

[`Columns`](/foldy/ru/docs/reference/stats/Columns.md) · [`Column`](/foldy/ru/docs/reference/stats/Column.md) · [`Stats.covarianceMatrix`](/foldy/ru/docs/reference/stats/Stats.covarianceMatrix.md) · [`Frame`](/foldy/ru/docs/reference/frame/Frame.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/internal/columns.ts#L8)
