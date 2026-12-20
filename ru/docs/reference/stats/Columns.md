# Columns

`@foldy/stats` · type

Группа именованных числовых входов. Передайте одну функцию проекции или словарь полей и селекторов. Ключи станут именами признаков или столбцов матрицы.

```ts
import type { Columns } from "@foldy/stats"
```

## TypeScript

```ts
type Columns<A extends object, K extends string, V = number | null | undefined> = ((fields: Frame.Fields<A>) => Readonly<Record<K, Frame.Expr<V>>>) | Readonly<Record<K, Reader<(fields: Frame.Fields<A>) => Frame.Expr<V>>>>;
```

### Типы из сигнатуры

```ts
type Reader<F> = F | FieldReader<F>;
```

### Другие пути импорта

- `import type { Columns } from "@foldy/stats/adapter"` · `Columns`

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

- [Справочник по статистике](/foldy/ru/docs/stats-api.md)

[`Column`](/foldy/ru/docs/reference/stats/Column.md) · [`NumericColumns`](/foldy/ru/docs/reference/stats/NumericColumns.md) · [`Stats.correlationMatrix`](/foldy/ru/docs/reference/stats/Stats.correlationMatrix.md) · [`Frame`](/foldy/ru/docs/reference/frame/Frame.md) · [`FieldReader`](/foldy/ru/docs/reference/stats/adapter/FieldReader.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/internal/columns.ts#L34)
