# Frame.FieldUpdate

`@foldy/frame` · type

Вызываемая проекция, заменяющая поле `K`. Параметр `V` описывает исходный тип. По умолчанию `Out` равен `V` и может его сузить. Свойство `field` называет изменяемое поле.

```ts
import type { Frame } from "@foldy/frame"
```

`Frame.FieldUpdate`

## TypeScript

```ts
interface FieldUpdate<K extends string, V, Out extends V = V> {
    (fields: Column<K, V>): Column<K, Out>;
    readonly field: K;
}
```

- [`Frame.FieldUpdate.field`](/foldy/ru/docs/reference/frame/Frame.FieldUpdate/#member-field) — Литеральное имя единственного поля, которое заменяет эта проекция.

### Типы из сигнатуры

```ts
type Column<K extends string, V> = Readonly<Record<K, Expr<V>>>;
```

### Другие пути импорта

- `import type { FieldUpdate } from "@foldy/frame/adapter"` · `FieldUpdate`
- `import type { FieldUpdate } from "@foldy/frame/selection"` · `FieldUpdate`

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"

const Row = Schema.Struct({ x: Schema.Number })
const x: Frame.Field<typeof Row.Type, "x"> = Frame.field(Row, "x")
const data = Frame.fromRows([{ x: 1 }, { x: 3 }])
const raise: Frame.FieldUpdate<"x", number> = x.over(n => n.add(1))
const plan = data.pipe(Frame.derive(raise))

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Результат

```json
[{"x":2},{"x":4}]
```

## См. также

- [Оптики и выборки](/foldy/ru/docs/optics.md)

[`field.over`](/foldy/ru/docs/reference/frame/field.over.md) · [`selection.over`](/foldy/ru/docs/reference/frame/selection.over.md) · [`Frame.derive`](/foldy/ru/docs/reference/frame/Frame.derive.md) · [`Frame.Expr`](/foldy/ru/docs/reference/frame/Frame.Expr.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/field.ts#L20)
