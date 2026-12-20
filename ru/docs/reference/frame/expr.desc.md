# expr.desc

`@foldy/frame` · member

Создаёт ключ сортировки по убыванию. Большие значения идут первыми.

```ts
import { Frame } from "@foldy/frame"
```

`expr: Frame.Expr<A, P>` · [`Frame.Expr`](/foldy/ru/docs/reference/frame/Frame.Expr.md)

```text
$.x.desc()
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const plan = Frame.fromRows([{ x: null }, { x: 2 }, { x: 1 }]).pipe(
  Frame.orderBy($ => [$.x.desc()]),
)

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Результат

```json
[{"x":2},{"x":1},{"x":null}]
```

## Поведение

Метод возвращает ключ. Для сортировки передайте его в `Frame.orderBy` или в порядок окна. Локально пропуски идут в конце при обоих направлениях. Перед сортировкой нормализуйте необязательные поля через `expr.fillNull(null)`. Ключ `NaN` приводит к `Frame.DataViolation` с правилом `unordered-sort-key`.

## TypeScript

```ts
(this: Expr<Literal, P>): SortKey<P>
```

## Диагностика

- [`unordered-sort-key`](/foldy/ru/docs/troubleshooting/#unordered-sort-key) — Ключ сортировки дал NaN. Проверьте или исправьте выражение перед `Frame.orderBy`.

## См. также

- [Строки и выражения](/foldy/ru/docs/queries.md)

- [Какая цена действовала на кассе?](/foldy/ru/docs/examples/quality/prices-at-sale.md)
- [Какая доля продаж у участников клуба?](/foldy/ru/docs/examples/frame/groups.md)
- [Перенести отчёт на Parquet](/foldy/ru/docs/examples/polars/parquet-report.md)

[`Frame.SortKey`](/foldy/ru/docs/reference/frame/Frame.SortKey.md) · [`Frame.orderBy`](/foldy/ru/docs/reference/frame/Frame.orderBy.md) · [`Frame.window`](/foldy/ru/docs/reference/frame/Frame.window.md) · [`Frame.Expr`](/foldy/ru/docs/reference/frame/Frame.Expr.md) · [`Literal`](/foldy/ru/docs/reference/frame/adapter/Literal.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/expr.ts#L147)
