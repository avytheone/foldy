# Frame.window

`@foldy/frame` · function

Добавляет значение предыдущей строки или максимум по разделу. Исходные строки остаются на своих местах.

```ts
import { Frame } from "@foldy/frame"
```

```text
Frame.window(plan, options)
plan.pipe(Frame.window(options))
```

Результат `Frame<Omit<A, keyof Added> & Added, E, R>`

## Исполняемый пример

[Подготовьте окружение](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в корне и выполните `bun main.ts`.

### Внутри pipe

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const readings = Frame.fromRows([
  { day: 2, x: 5 }, { day: 1, x: 7 },
])
const lagged = readings.pipe(Frame.window({
  partitionBy: () => [],
  orderBy: $ => [$.day.asc()],
  derive: ($, w) => ({ prior: w.lag($.x) }),
}))
const plan = lagged.pipe(Frame.window({
  partitionBy: () => [],
  frame: "whole-partition",
  derive: ($, w) => ({ peak: w.max($.x) }),
}))

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

### Прямой вызов

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const readings = Frame.fromRows([
  { day: 2, x: 5 }, { day: 1, x: 7 },
])
const lagged = Frame.window(readings, {
  partitionBy: () => [],
  orderBy: $ => [$.day.asc()],
  derive: ($, w) => ({ prior: w.lag($.x) }),
})
const plan = Frame.window(lagged, {
  partitionBy: () => [],
  frame: "whole-partition",
  derive: ($, w) => ({ peak: w.max($.x) }),
})

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

### Результат обоих вариантов

```json
[{"day":2,"x":5,"prior":7,"peak":7},{"day":1,"x":7,"prior":null,"peak":7}]
```

## Как найти предыдущую строку?

Функция `partitionBy` возвращает массив выражений. Для одного раздела используйте `() => []`. Задайте непустой `orderBy` с дополнительным ключом для разрешения совпадений. В `derive` вызов `w.lag(value)` берёт значение непосредственно предыдущей строки в этом порядке. Первая строка получает `null`. Строка с пропуском занимает своё место. Удалите её заранее, только если ищете предыдущее известное значение.

Порядок окна не сортирует результат. В примере день 2 остаётся первым, хотя предыдущее значение берётся из дня 1. Чтобы отсортировать результат, примените `Frame.orderBy` отдельно.

## Один максимум для всех строк

Другой вариант — передать `frame: "whole-partition"` без `orderBy` и вызвать `w.max(value)`. Все строки раздела получат наибольшее известное значение, в том числе строки с пропуском. Если пропуски везде, результат равен `null`. Оба варианта выводят допускающие пропуск столбцы по `derive`. Совпадение имени заменяет прежнее поле.

## Ограничения и ошибки

Локальный исполнитель накапливает строки в памяти. На пустом входе строк нет. План сохраняет ошибки и сервисы источника. Оконное выражение принадлежит конкретному вызову. Чтобы сдвинуть максимум, соедините два окна последовательно. Polars отклоняет оконные операции.

## TypeScript

Перегрузка 1

```ts
<A extends object, const P extends Projection>(options: OrderedLag<A, P>): Transform<A, Merge<A, Values<P>>>
```

Перегрузка 2

```ts
<A extends object, const P extends Projection>(options: WholePartition<A, P>): Transform<A, Merge<A, Values<P>>>
```

Перегрузка 3

```ts
<A extends object, E, R, const P extends Projection>(self: Frame<A, E, R>, options: OrderedLag<A, P>): Frame<Merge<A, Values<P>>, E, R>
```

Перегрузка 4

```ts
<A extends object, E, R, const P extends Projection>(self: Frame<A, E, R>, options: WholePartition<A, P>): Frame<Merge<A, Values<P>>, E, R>
```

### Типы из сигнатуры

```ts
type Projection<P extends ExprPhase = "row"> = {
    readonly [column: string]: Expr<unknown, P>;
    readonly [column: symbol]: never;
};
```

```ts
type OrderedLag<A extends object, P> = Partition<A> & {
    readonly frame?: never;
    readonly orderBy: (fields: Fields<A>) => NonEmpty<SortKey>;
    readonly derive: (fields: Fields<A>, window: LagWindow) => P;
};
```

```ts
type Partition<A extends object> = {
    readonly partitionBy: (fields: Fields<A>) => ReadonlyArray<Expr<Literal>>;
};
```

```ts
type NonEmpty<A> = readonly [
    A,
    ...ReadonlyArray<A>
];
```

```ts
type Merge<A, B> = Simplify<Omit<A, keyof B> & B>;
```

```ts
type Simplify<A> = {
    [K in keyof A]: A[K];
};
```

```ts
type Values<P> = {
    readonly [K in keyof P]: ExprValue<P[K]>;
};
```

```ts
type WholePartition<A extends object, P> = Partition<A> & {
    readonly frame: "whole-partition";
    readonly orderBy?: never;
    readonly derive: (fields: Fields<A>, window: WholePartitionWindow) => P;
};
```

### Другие пути импорта

- `import type { window } from "@foldy/frame/adapter"` · `typeof window`

## См. также

- [Оконные функции](/foldy/ru/docs/window.md)

- [Сколько продали за ночь?](/foldy/ru/docs/examples/frame/window.md)

[`Frame.orderBy`](/foldy/ru/docs/reference/frame/Frame.orderBy.md) · [`Frame.derive`](/foldy/ru/docs/reference/frame/Frame.derive.md) · [`Frame.summarize`](/foldy/ru/docs/reference/frame/Frame.summarize.md) · [`LagWindow`](/foldy/ru/docs/reference/frame/adapter/LagWindow.md) · [`WholePartitionWindow`](/foldy/ru/docs/reference/frame/adapter/WholePartitionWindow.md) · [`Frame.ExprPhase`](/foldy/ru/docs/reference/frame/Frame.ExprPhase.md) · [`Frame.Expr`](/foldy/ru/docs/reference/frame/Frame.Expr.md) · [`Frame.Fields`](/foldy/ru/docs/reference/frame/Frame.Fields.md) · [`Literal`](/foldy/ru/docs/reference/frame/adapter/Literal.md) · [`Frame.SortKey`](/foldy/ru/docs/reference/frame/Frame.SortKey.md) · [`Frame.Transform`](/foldy/ru/docs/reference/frame/Frame.Transform.md) · [`ExprValue`](/foldy/ru/docs/reference/frame/adapter/ExprValue.md) · [`Frame`](/foldy/ru/docs/reference/frame/Frame.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/frame.ts#L314)
