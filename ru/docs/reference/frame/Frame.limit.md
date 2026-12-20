# Frame.limit

`@foldy/frame` · function

Ограничивает вход всех последующих шагов первыми `n` строками. Результат остаётся ленивым фреймом.

```ts
import { Frame } from "@foldy/frame"
```

```text
Frame.limit(plan, 10)
plan.pipe(Frame.limit(10))
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

### Внутри pipe

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const data = Frame.fromRows([{ x: 1 }, { x: 2 }])
const plan = data.pipe(
  Frame.limit(1),
  Frame.summarize(() => ({ rows: Frame.count() })),
)

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

### Прямой вызов

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const data = Frame.fromRows([{ x: 1 }, { x: 2 }])
const plan = Frame.limit(data, 1).pipe(
  Frame.summarize(() => ({ rows: Frame.count() })),
)

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

### Результат обоих вариантов

```json
[{"rows":1}]
```

## Поведение

Укажите неотрицательное целое в безопасном диапазоне. Ноль не даёт строк. Более короткий вход сохраняется вместе с пропусками. Неверная граница даёт `Frame.InvalidPlan`. Лимит работает локально и в Polars. Сортировка или проверка соединения перед ним всё ещё может прочитать весь источник.

## TypeScript

Перегрузка 1

```ts
(rows: number): SameRows
```

Перегрузка 2

```ts
<A extends object, E, R>(self: Frame<A, E, R>, rows: number): Frame<A, E, R>
```

### Типы из сигнатуры

```ts
type SameRows = <A extends object, E, R>(self: Frame<A, E, R>) => Frame<A, E, R>;
```

### Другие пути импорта

- `import type { limit } from "@foldy/frame/adapter"` · `typeof limit`

## См. также

- [Результаты и ошибки](/foldy/ru/docs/results.md)

- [Найти смену, которая сильнее всего влияет на модель](/foldy/ru/docs/examples/stats/weekly-errors.md)
- [Найти недельный ритм в ошибках прогноза](/foldy/ru/docs/examples/forecast/changes.md)
- [Повторить семь воскресных заказов](/foldy/ru/docs/examples/forecast/backtest.md)

[`Frame.preview`](/foldy/ru/docs/reference/frame/Frame.preview.md) · [`Frame.collect`](/foldy/ru/docs/reference/frame/Frame.collect.md) · [`Frame.slice`](/foldy/ru/docs/reference/frame/Frame.slice.md) · [`Frame.orderBy`](/foldy/ru/docs/reference/frame/Frame.orderBy.md) · [`Frame`](/foldy/ru/docs/reference/frame/Frame.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/frame.ts#L399)
