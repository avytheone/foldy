# SelectFields

`@foldy/frame/selection` · type

Тип функции `.select`. При `Filtered` равном `true` получается `Matching`, а при `false` — позиционная выборка только для чтения.

```ts
import type { SelectFields } from "@foldy/frame/selection"
```

## TypeScript

```ts
interface SelectFields<A extends object, Filtered extends boolean> {
    <const F extends FieldList>(...fields: F & FixedFields<F>): Filtered extends true ? Matching<A, F> : Selection<A, F>;
}
```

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
type FixedFields<F extends FieldList> = number extends F["length"] ? never : true extends Types.IsUnion<F> ? never : {
    [I in keyof F]: [
        FieldInput<F[I]>
    ] extends [
        never
    ] ? never : true extends Types.IsUnion<F[I]["name"]> ? never : F[I];
};
```

```ts
type FieldInput<F> = F extends Field<infer S, infer K> ? Pick<S, K> : never;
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

## Поведение

Передайте выборку в `Frame.select` для применения к совместимому фрейму. Список полей должен быть фиксированным непустым кортежем. Повтор поля оставит его один раз. Условие с одним полем подходит и для `Frame.update`. Выборка по позициям доступна только для чтения.

## См. также

- [Оптики и выборки](/foldy/ru/docs/optics.md)

[`condition.select`](/foldy/ru/docs/reference/frame/selection/condition.select.md) · [`Selection`](/foldy/ru/docs/reference/frame/selection/Selection.md) · [`Matching`](/foldy/ru/docs/reference/frame/selection/Matching.md) · [`Frame.Field`](/foldy/ru/docs/reference/frame/Frame.Field-type.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/selection.ts#L26)
