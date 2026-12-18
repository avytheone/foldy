# Что заканчивается на полке?

Осталась одна копия Relay и две Orbit. У Mono ровно три экземпляра, поэтому в списке его нет.

[Подготовка](/foldy/ru/docs/start.md). Запустите из корня репозитория.

```sh
bun packages/frame/examples/shelf.ts
```

[frame/examples/shelf.ts](https://github.com/avytheone/foldy/blob/main/packages/frame/examples/shelf.ts)

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

export const shelf = Frame.fromRows([
  { title: "Orbit", copies: 2 },
  { title: "Dunes", copies: 6 },
  { title: "Relay", copies: 1 },
  { title: "Mono", copies: 3 },
])

export const lowStock = (below: number) => shelf.pipe(
  Frame.where($ => $.copies.lt(below)),
  Frame.orderBy($ => [$.copies.asc(), $.title.asc()]),
)

if (import.meta.main) {
  const report = lowStock(3).pipe(Frame.collect, Effect.provide(Frame.local))
  console.table(await Effect.runPromise(report))
}
```

Фильтр проверяет условие для каждой строки. Оставим товары, у которых остаток строго меньше трёх. Если заменить «меньше» на «не больше», в результат попадут и товары с остатком три.

[Первые шаги](/foldy/ru/docs/start.md)

## API в коде

[`Frame.fromRows`](/foldy/ru/docs/reference/frame/Frame.fromRows.md) · [`Frame.where`](/foldy/ru/docs/reference/frame/Frame.where.md) · [`expr.lt`](/foldy/ru/docs/reference/frame/expr.lt.md) · [`Frame.orderBy`](/foldy/ru/docs/reference/frame/Frame.orderBy.md) · [`expr.asc`](/foldy/ru/docs/reference/frame/expr.asc.md) · [`Frame.collect`](/foldy/ru/docs/reference/frame/Frame.collect.md) · [`Frame.local`](/foldy/ru/docs/reference/frame/Frame.local.md)
