# Что знал закупщик на третий день?

Последний замер дал четыре. Обратное заполнение взяло ноль из пятого дня. Для Orbit в обоих направлениях остаётся пропуск.

[Подготовка](/foldy/ru/docs/start.md). Запустите из корня репозитория.

```sh
bun packages/frame/examples/ordered-window.ts
```

[frame/examples/ordered-window.ts](https://github.com/avytheone/foldy/blob/main/packages/frame/examples/ordered-window.ts)

```ts
import { Frame } from "@foldy/frame"
import { Effect } from "effect"

export interface Count {
  sku: string
  day: number
  id: number
  copies: number | null
}

// Counts 3 and 4 share a day. The source sequence id breaks the tie.
export const counts: readonly Count[] = [
  { sku: "Relay", day: 1, id: 1, copies: null },
  { sku: "Relay", day: 2, id: 2, copies: 4 },
  { sku: "Relay", day: 3, id: 3, copies: null },
  { sku: "Relay", day: 3, id: 4, copies: null },
  { sku: "Relay", day: 5, id: 5, copies: 0 },
  { sku: "Relay", day: 6, id: 6, copies: null },
  { sku: "Orbit", day: 3, id: 7, copies: null },
]

export function history<E, R>(source: Frame<Count, E, R>) {
  return source.pipe(Frame.window({
    partitionBy: $ => [$.sku],
    orderBy: $ => [$.day.asc(), $.id.asc()],
    derive: ($, w) => ({
      position: w.rowNumber(),
      twoBack: w.lag($.copies, 2),
      next: w.lead($.copies),
      lastKnown: w.forwardFill($.copies),
      // A retrospective view only. Later counts were unavailable on the day of sale.
      nextKnown: w.backwardFill($.copies),
    }),
  }))
}

if (import.meta.main) {
  const program = history(Frame.fromRows(counts)).pipe(
    Frame.select($ => ({
      id: $.id, position: $.position, twoBack: $.twoBack, next: $.next,
      lastKnown: $.lastKnown, nextKnown: $.nextKnown,
    })),
    Frame.collect,
    Effect.provide(Frame.local),
  )
  console.log(JSON.stringify(await Effect.runPromise(program), null, 2))
}
```

При прямом заполнении в пропуск переносят последнее известное значение, при обратном берут следующее. Если замеры поступают в хронологическом порядке, на момент пропуска доступно только предыдущее значение.

[Оконные функции](/foldy/ru/docs/window.md)

## API в коде

[`Frame.window`](/foldy/ru/docs/reference/frame/Frame.window.md) · [`expr.asc`](/foldy/ru/docs/reference/frame/expr.asc.md) · [`Frame.fromRows`](/foldy/ru/docs/reference/frame/Frame.fromRows.md) · [`Frame.select`](/foldy/ru/docs/reference/frame/Frame.select.md) · [`Frame.collect`](/foldy/ru/docs/reference/frame/Frame.collect.md) · [`Frame.local`](/foldy/ru/docs/reference/frame/Frame.local.md)
