# Frame.window

`@foldy/frame` · function

Читает соседние строки, заполняет пропуски, нумерует строки или повторяет максимум. Сохраняет входной порядок.

```ts
import { Frame } from "@foldy/frame"
```

```text
Frame.window(plan, options)
plan.pipe(Frame.window(options))
```

Результат `Frame<Omit<A, keyof Added> & Added, E, R>`

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

### Внутри pipe

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const readings = Frame.fromRows([
  { day: 2, x: null }, { day: 3, x: 0 }, { day: 1, x: 7 },
])
const lagged = readings.pipe(Frame.window({
  partitionBy: () => [],
  orderBy: $ => [$.day.asc()],
  derive: ($, w) => ({
    n: w.rowNumber(), prior: w.lag($.x), next: w.lead($.x, 2),
    past: w.forwardFill($.x), future: w.backwardFill($.x),
  }),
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
  { day: 2, x: null }, { day: 3, x: 0 }, { day: 1, x: 7 },
])
const lagged = Frame.window(readings, {
  partitionBy: () => [],
  orderBy: $ => [$.day.asc()],
  derive: ($, w) => ({
    n: w.rowNumber(), prior: w.lag($.x), next: w.lead($.x, 2),
    past: w.forwardFill($.x), future: w.backwardFill($.x),
  }),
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
[{"day":2,"x":null,"n":2,"prior":7,"next":null,"past":7,"future":0,"peak":7},{"day":3,"x":0,"n":3,"prior":null,"next":null,"past":0,"future":0,"peak":7},{"day":1,"x":7,"n":1,"prior":null,"next":0,"past":7,"future":7,"peak":7}]
```

## Как найти предыдущую строку?

Для одной последовательности передайте `partitionBy: () => []`, для независимых разделов укажите ключи. В упорядоченном окне нужен хотя бы один ключ `orderBy`. Пропуски идут в конце, строки сравниваются по UTF-16, при равенстве сохраняется входной порядок. Для воспроизводимости добавьте уникальный последний ключ. `w.rowNumber()` начинает каждый раздел с 1. Порядок вывода задаёт отдельный `Frame.orderBy`.

`w.lag(value, offset)` смотрит назад, `w.lead(value, offset)` вперёд. Укажите положительное безопасное целое число, по умолчанию 1. Считаются строки вместе с пропусками независимо от прошедшего времени. За пределами раздела ответ равен `null`. В существующей позиции сохраняется исходное значение, в том числе `undefined`.

## Заполнение внутри раздела

`w.forwardFill(value)` заполняет пропуск ближайшим предыдущим известным значением. `w.backwardFill(value)` берёт ближайшее следующее. Оба сохраняют известные ячейки, возвращают `null`, если подстановка невозможна, и не пересекают границу раздела. Оставьте исходное поле для сверки. При `lead` и обратном заполнении в прогноз могут попасть данные из будущего.

## Один максимум для всех строк

Для `frame: "whole-partition"` опустите `orderBy` и используйте `w.max(value)`. Все строки раздела получат наибольшее известное значение. Если пропуски везде, результат равен `null`. В обоих режимах совпадение имени заменяет прежнее поле. Все выражения читают один вход.

## Ограничения и ошибки

Локальный исполнитель хранит строки в памяти. На пустом входе строк нет. Ошибки и сервисы источника сохраняются. Оконное выражение принадлежит конкретному вызову. Результат можно использовать в следующем окне. Polars поддерживает упорядоченные окна. Для `sqrt`, `log`, `exp` или `Time.localDate` внутри аргумента сначала вычислите поле в отдельной проекции. Для максимума по разделу нужен `Frame.local`.

## TypeScript

Перегрузка 1

```ts
<A extends object, const P extends Projection>(options: OrderedWindow<A, P>): Transform<A, Merge<A, Values<P>>>
```

Перегрузка 2

```ts
<A extends object, const P extends Projection>(options: WholePartition<A, P>): Transform<A, Merge<A, Values<P>>>
```

Перегрузка 3

```ts
<A extends object, E, R, const P extends Projection>(self: Frame<A, E, R>, options: OrderedWindow<A, P>): Frame<Merge<A, Values<P>>, E, R>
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
type OrderedWindow<A extends object, P> = Partition<A> & {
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

- [Какая цена действовала на кассе?](/foldy/ru/docs/examples/quality/prices-at-sale.md)
- [Сколько продали за ночь?](/foldy/ru/docs/examples/frame/window.md)
- [Что знал закупщик на третий день?](/foldy/ru/docs/examples/frame/ordered-window.md)

[`Frame.orderBy`](/foldy/ru/docs/reference/frame/Frame.orderBy.md) · [`Frame.derive`](/foldy/ru/docs/reference/frame/Frame.derive.md) · [`Frame.summarize`](/foldy/ru/docs/reference/frame/Frame.summarize.md) · [`LagWindow`](/foldy/ru/docs/reference/frame/adapter/LagWindow.md) · [`WholePartitionWindow`](/foldy/ru/docs/reference/frame/adapter/WholePartitionWindow.md) · [`Frame.ExprPhase`](/foldy/ru/docs/reference/frame/Frame.ExprPhase.md) · [`Frame.Expr`](/foldy/ru/docs/reference/frame/Frame.Expr.md) · [`Frame.Fields`](/foldy/ru/docs/reference/frame/Frame.Fields.md) · [`Literal`](/foldy/ru/docs/reference/frame/adapter/Literal.md) · [`Frame.SortKey`](/foldy/ru/docs/reference/frame/Frame.SortKey.md) · [`Frame.Transform`](/foldy/ru/docs/reference/frame/Frame.Transform.md) · [`ExprValue`](/foldy/ru/docs/reference/frame/adapter/ExprValue.md) · [`Frame`](/foldy/ru/docs/reference/frame/Frame.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/frame.ts#L326)
