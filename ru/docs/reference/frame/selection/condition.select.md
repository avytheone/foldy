# condition.select

`@foldy/frame/selection` · member

Соединяет условие и оптики полей. Фильтрация идёт до проекции, поэтому в условии можно читать столбцы, которые затем исчезнут.

```ts
import { Selection } from "@foldy/frame/selection"
```

`condition: Condition<A>` · [`Condition`](/foldy/ru/docs/reference/frame/selection/Condition.md)

```text
const target = condition.select(x)
plan.pipe(Frame.select(target))
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Selection } from "@foldy/frame/selection"

const Row = Schema.Struct({ x: Schema.Number }).pipe(Selection.withOptics)
const x = Row.optic($ => $.x)
const data = Frame.fromRows([{ x: 1 }, { x: 3 }])
const condition = Selection.where(Row, $ => $.x.gt(1))
const plan = data.pipe(Frame.select(condition.select(x)))
const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Результат

```json
[{"x":3}]
```

## Поведение

Передайте выборку в `Frame.select` для применения к совместимому фрейму. Список полей должен быть фиксированным непустым кортежем. Повтор поля оставит его один раз. Условие с одним полем подходит и для `Frame.update`. Выборка по позициям доступна только для чтения.

## TypeScript

```ts
<const F extends FieldList>(...fields: F & FixedFields<F>): Matching<A, F>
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

## См. также

- [Оптики и выборки](/foldy/ru/docs/optics.md)

- [Какие ценники заменить?](/foldy/ru/docs/examples/frame/optics.md)
- [Сравнить цены пластинок в наличии](/foldy/ru/docs/examples/stats/offer-prices.md)
- [Ограничить историю 70-м днём](/foldy/ru/docs/examples/forecast/week-11.md)

[`Selection.where`](/foldy/ru/docs/reference/frame/selection/Selection.where.md) · [`Matching`](/foldy/ru/docs/reference/frame/selection/Matching.md) · [`Frame.select`](/foldy/ru/docs/reference/frame/Frame.select.md) · [`Frame.update`](/foldy/ru/docs/reference/frame/Frame.update.md) · [`Frame.Field`](/foldy/ru/docs/reference/frame/Frame.Field-type.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/selection.ts#L32)
