# Frame.takeAt

`@foldy/frame` · function

Выбирает позиции с нуля в заданном порядке. Повтор позиции повторяет строку. Отрицательная позиция отсчитывается с конца.

```ts
import { Frame } from "@foldy/frame"
```

```text
Frame.takeAt(plan, [-1, 0, -1])
plan.pipe(Frame.takeAt([-1, 0, -1]))
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

### Внутри pipe

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const data = Frame.fromRows([{ x: 1 }, { x: 2 }])
const plan = data.pipe(Frame.takeAt([-1, 0, -1]))

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

### Прямой вызов

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const data = Frame.fromRows([{ x: 1 }, { x: 2 }])
const plan = Frame.takeAt(data, [-1, 0, -1])

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

### Результат обоих вариантов

```json
[{"x":2},{"x":1},{"x":2}]
```

## Поведение

Позиции копируются в план. Дробные числа и небезопасные целые приводят к `Frame.InvalidPlan`. Любая отсутствующая позиция, в том числе в пустой таблице, даёт `position-out-of-bounds`. При пустом запросе строк нет. Локальный исполнитель и Polars сохраняют все поля.

## TypeScript

Перегрузка 1

```ts
(positions: ReadonlyArray<number>): SameRows
```

Перегрузка 2

```ts
<A extends object, E, R>(self: Frame<A, E, R>, positions: ReadonlyArray<number>): Frame<A, E, R>
```

### Типы из сигнатуры

```ts
type SameRows = <A extends object, E, R>(self: Frame<A, E, R>) => Frame<A, E, R>;
```

### Другие пути импорта

- `import type { takeAt } from "@foldy/frame/adapter"` · `typeof takeAt`

## Диагностика

- [`position-out-of-bounds`](/foldy/ru/docs/troubleshooting/#position-out-of-bounds) — Позиция `Frame.takeAt` вне результата. Проверьте предыдущие фильтры и число строк после сортировки.

## См. также

- [Строки и выражения](/foldy/ru/docs/queries.md)

- [Найти альбом по заявке](/foldy/ru/docs/examples/frame/indexing.md)

[`Frame.slice`](/foldy/ru/docs/reference/frame/Frame.slice.md) · [`Frame.indexBy`](/foldy/ru/docs/reference/frame/Frame.indexBy.md) · [`Selection.takeAt`](/foldy/ru/docs/reference/frame/selection/Selection.takeAt.md) · [`Frame.orderBy`](/foldy/ru/docs/reference/frame/Frame.orderBy.md) · [`Frame`](/foldy/ru/docs/reference/frame/Frame.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/frame.ts#L91)
