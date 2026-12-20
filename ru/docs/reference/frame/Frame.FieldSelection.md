# Frame.FieldSelection

`@foldy/frame` · type

Вызываемое условие на одно поле. Примените его к `$` внутри функции запроса, чтобы получить свежее выражение, или передайте прямо в `Frame.where` в конвейере.

```ts
import type { Frame } from "@foldy/frame"
```

`Frame.FieldSelection`

## TypeScript

```ts
interface FieldSelection<K extends string, V> {
    (fields: Column<K, V>): Expr<boolean | null>;
    readonly over: (change: Change<V>) => FieldUpdate<K, V>;
}
```

- [`Frame.FieldSelection.over`](/foldy/ru/docs/reference/frame/Frame.FieldSelection/#member-over) — Строит условное изменение поля, по которому задано условие. [Пример](/foldy/ru/docs/reference/frame/selection.over.md)

[`selection.over`](/foldy/ru/docs/reference/frame/selection.over.md)

### Типы из сигнатуры

```ts
type Column<K extends string, V> = Readonly<Record<K, Expr<V>>>;
```

```ts
type Change<V, Out extends V = V> = (value: Expr<V>) => Expr<Out>;
```

### Другие пути импорта

- `import type { FieldSelection } from "@foldy/frame/adapter"` · `FieldSelection`
- `import type { FieldSelection } from "@foldy/frame/selection"` · `FieldSelection`

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"

const Row = Schema.Struct({ x: Schema.Number })
const x: Frame.Field<typeof Row.Type, "x"> = Frame.field(Row, "x")
const data = Frame.fromRows([{ x: 1 }, { x: 3 }])
const low: Frame.FieldSelection<"x", number> = x.when(n => n.lt(2))
const plan = data.pipe(Frame.where(low))

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Результат

```json
[{"x":1}]
```

## См. также

- [Оптики и выборки](/foldy/ru/docs/optics.md)

[`field.when`](/foldy/ru/docs/reference/frame/field.when.md) · [`Frame.where`](/foldy/ru/docs/reference/frame/Frame.where.md) · [`Frame.countWhere`](/foldy/ru/docs/reference/frame/Frame.countWhere.md) · [`selection.over`](/foldy/ru/docs/reference/frame/selection.over.md) · [`Frame.Expr`](/foldy/ru/docs/reference/frame/Frame.Expr.md) · [`Frame.FieldUpdate`](/foldy/ru/docs/reference/frame/Frame.FieldUpdate.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/field.ts#L26)
