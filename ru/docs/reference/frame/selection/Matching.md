# Matching

`@foldy/frame/selection` · type

Выборка строк по условию. Если поле одно, такую выборку можно использовать для изменения.

```ts
import type { Matching } from "@foldy/frame/selection"
```

## TypeScript

```ts
interface Matching<A extends object, F extends FieldList> extends Selection<A, F> {
    readonly rows: Predicate<A>;
}
```

```ts
_tag: "Selection"
fields: F
```

- [`Matching._tag`](/foldy/ru/docs/reference/frame/selection/Matching/#member-_tag) — Признак переиспользуемого выбора строк и столбцов.
- [`Matching.fields`](/foldy/ru/docs/reference/frame/selection/Matching/#member-fields) — Фиксированный непустой список оптик полей. В результате остаются столбцы с этими именами.
- [`Matching.rows`](/foldy/ru/docs/reference/frame/selection/Matching/#member-rows) — Предикат, выбирающий каждую строку не более одного раза. Совпадение для одного поля подходит для `Frame.update`.

### Типы из сигнатуры

```ts
type FieldList = NonEmpty<FieldRef>;
```

```ts
type NonEmpty<A> = readonly [
    A,
    ...ReadonlyArray<A>
];
```

```ts
type FieldRef = {
    readonly name: string;
};
```

```ts
type Predicate<A extends object> = (fields: Fields<A>) => Expr<boolean | null>;
```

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

## См. также

- [Оптики и выборки](/foldy/ru/docs/optics.md)

[`Condition`](/foldy/ru/docs/reference/frame/selection/Condition.md) · [`Frame.update`](/foldy/ru/docs/reference/frame/Frame.update.md) · [`Selection`](/foldy/ru/docs/reference/frame/selection/Selection.md) · [`Frame.Fields`](/foldy/ru/docs/reference/frame/Frame.Fields.md) · [`Frame.Expr`](/foldy/ru/docs/reference/frame/Frame.Expr.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/selection.ts#L21)
