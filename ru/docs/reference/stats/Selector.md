# Selector

`@foldy/stats` · type

Функция от выражений полей строки к выражению измерения. Ячейка может быть необязательной или допускать пропуск. Используйте методы выражений.

```ts
import type { Selector } from "@foldy/stats"
```

## TypeScript

```ts
type Selector<A extends object, V> = (fields: Frame.Fields<A>) => Frame.Expr<V | null | undefined>;
```

### Другие пути импорта

- `import type { Selector } from "@foldy/stats/adapter"` · `Selector`

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import {
  Stats, type Analysis, type Description, type Selector, type SampleOptions, type SampleSize,
} from "@foldy/stats"

type Row = { x: number | null }
const value: Selector<Row, number> = $ => $.x
const options: SampleOptions = { missing: "drop", maxRows: 2 }
const data = Frame.fromRows<Row>([{ x: 1 }, { x: null }])
const read: Analysis<Description, never, never> =
  Stats.describe(data, { value, ...options })
const { n, dropped }: SampleSize = await Effect.runPromise(read.pipe(
  Effect.provide(Frame.local),
))
console.log(JSON.stringify({ n, dropped }))
```

Результат

```json
{"n":1,"dropped":1}
```

## См. также

- [Справочник по статистике](/foldy/ru/docs/stats-api.md)

[`Column`](/foldy/ru/docs/reference/stats/Column.md) · [`Frame.Fields`](/foldy/ru/docs/reference/frame/Frame.Fields.md) · [`Stats.describe`](/foldy/ru/docs/reference/stats/Stats.describe.md) · [`Frame`](/foldy/ru/docs/reference/frame/Frame.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/internal/columns.ts#L7)
