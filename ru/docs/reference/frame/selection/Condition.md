# Condition

`@foldy/frame/selection` · type

Вызываемое условие строки с методом `select`. Параметр типа определяет требования к входу.

```ts
import type { Condition } from "@foldy/frame/selection"
```

## TypeScript

```ts
interface Condition<A extends object> {
    (fields: Fields<A>): Expr<boolean | null>;
    readonly select: SelectFields<A, true>;
}
```

- [`Condition.select`](/foldy/ru/docs/reference/frame/selection/Condition/#member-select) — Соединяет условие и оптики полей. Фильтрация идёт до проекции, поэтому в условии можно читать столбцы, которые затем исчезнут. [Пример](/foldy/ru/docs/reference/frame/selection/condition.select.md)

[`condition.select`](/foldy/ru/docs/reference/frame/selection/condition.select.md)

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import {
  Selection, type WithOptics, type Condition, type SelectFields, type Matching,
} from "@foldy/frame/selection"

const fields = { stock: Schema.Number }
const Row: WithOptics<typeof fields> =
  Schema.Struct(fields).pipe(Selection.withOptics)
type Row = typeof Row.Type
const stock = Row.optic($ => $.stock)
const low: Condition<Row> = Selection.where(Row, $ => $.stock.lt(2))
const choose: SelectFields<Row, true> = low.select
const target: Matching<Row, readonly [typeof stock]> = choose(stock)

const read = Frame.fromRows([{ stock: 1 }, { stock: 4 }]).pipe(
  Frame.update(target, n => n.add(2)), Frame.collect,
  Effect.provide(Frame.local),
)
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Результат

```json
[{"stock":3},{"stock":4}]
```

## Поведение

Передайте выборку в `Frame.select` для применения к совместимому фрейму. Список полей должен быть фиксированным непустым кортежем. Повтор поля оставит его один раз. Условие с одним полем подходит и для `Frame.update`. Выборка по позициям доступна только для чтения.

## См. также

- [Оптики и выборки](/foldy/ru/docs/optics.md)

[`Selection.where`](/foldy/ru/docs/reference/frame/selection/Selection.where.md) · [`condition.select`](/foldy/ru/docs/reference/frame/selection/condition.select.md) · [`Frame.where`](/foldy/ru/docs/reference/frame/Frame.where.md) · [`Frame.Fields`](/foldy/ru/docs/reference/frame/Frame.Fields.md) · [`Frame.Expr`](/foldy/ru/docs/reference/frame/Frame.Expr.md) · [`SelectFields`](/foldy/ru/docs/reference/frame/selection/SelectFields.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/selection.ts#L30)
