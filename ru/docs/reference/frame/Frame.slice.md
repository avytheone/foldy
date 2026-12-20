# Frame.slice

`@foldy/frame` · function

Оставляет строки от `start` включительно до `end` исключительно. Отсчёт начинается с нуля, отрицательные границы считаются с конца.

```ts
import { Frame } from "@foldy/frame"
```

```text
Frame.slice(plan, 1, 3)
plan.pipe(Frame.slice(1, 3))
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

### Прямой вызов

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const data = Frame.fromRows([{ x: 1 }, { x: 2 }, { x: 3 }])
const plan = Frame.slice(data, 1, 3)

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

### Внутри pipe

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const data = Frame.fromRows([{ x: 1 }, { x: 2 }, { x: 3 }])
const plan = data.pipe(Frame.slice(1, 3))

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

### Результат обоих вариантов

```json
[{"x":2},{"x":3}]
```

## Поведение

Без `end` выбирается остаток. Границы обрезаются по длине входа. Обратный диапазон и пустой вход не дают строк. Нужны безопасные целые числа, иначе возможен `Frame.InvalidPlan`. Отрицательные границы могут потребовать чтения до конца. Форма строки и пропуски сохраняются локально и в Polars.

## TypeScript

Перегрузка 1

```ts
(start: number, end?: number): SameRows
```

Перегрузка 2

```ts
<A extends object, E, R>(self: Frame<A, E, R>, start: number, end?: number): Frame<A, E, R>
```

### Типы из сигнатуры

```ts
type SameRows = <A extends object, E, R>(self: Frame<A, E, R>) => Frame<A, E, R>;
```

### Другие пути импорта

- `import type { slice } from "@foldy/frame/adapter"` · `typeof slice`

## См. также

- [Строки и выражения](/foldy/ru/docs/queries.md)

- [Найти альбом по заявке](/foldy/ru/docs/examples/frame/indexing.md)

[`Frame.takeAt`](/foldy/ru/docs/reference/frame/Frame.takeAt.md) · [`Frame.limit`](/foldy/ru/docs/reference/frame/Frame.limit.md) · [`Selection.slice`](/foldy/ru/docs/reference/frame/selection/Selection.slice.md) · [`Frame`](/foldy/ru/docs/reference/frame/Frame.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/frame.ts#L84)
