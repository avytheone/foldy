# Column

`@foldy/stats` · type

Совместимая оптика поля или селектор для одной роли типа `V` у строк `A`. Поле использует декодированный тип без повторной валидации.

```ts
import type { Column } from "@foldy/stats"
```

## TypeScript

```ts
type Column<A extends object, V> = Reader<Selector<A, V>>;
```

### Типы из сигнатуры

```ts
type Reader<F> = F | FieldReader<F>;
```

### Другие пути импорта

- `import type { Column } from "@foldy/stats/adapter"` · `Column`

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

## См. также

- [Оптики и выборки](/foldy/ru/docs/optics.md)

[`Selector`](/foldy/ru/docs/reference/stats/Selector.md) · [`Frame.field`](/foldy/ru/docs/reference/frame/Frame.field.md) · [`Columns`](/foldy/ru/docs/reference/stats/Columns.md) · [`FieldReader`](/foldy/ru/docs/reference/stats/adapter/FieldReader.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/internal/columns.ts#L18)
