# Привести каталог в порядок

В продаже три альбома. У двух общий лейбл, у третьего вместо отсутствующего названия выводится подсказка.

[Подготовка](/foldy/ru/docs/start.md). Запустите из корня репозитория.

```sh
bun packages/frame/examples/catalog.ts
```

[frame/examples/catalog.ts](https://github.com/avytheone/foldy/blob/main/packages/frame/examples/catalog.ts)

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"

class Available extends Frame.Filter("side-b/Available", {
  requires: { copies: Schema.NullOr(Schema.Number) },
  where: $ => $.copies.gt(0),
}) {}

const catalog = Frame.fromRows([
  { title: "Orbit", label: "Arc", copies: 2 },
  { title: "Dunes", label: null, copies: 6 },
  { title: "Relay", label: "Arc", copies: 1 },
  { title: "Demo", label: "Test", copies: null },
])

const available = catalog.pipe(
  Frame.where(Available),
  Frame.where($ => $.title.isIn(["Demo", "Test pressing"]).eq(false)),
)
const result = Effect.all({
  titles: available.pipe(Frame.distinct("title"), Frame.orderBy($ => [$.title.asc()]), Frame.collect),
  labels: available.pipe(Frame.summarize($ => ({ known: Frame.nUnique($.label) })), Frame.collect),
  display: available.pipe(Frame.select($ => ({ album: $.title, label: $.label.fillNull("Unknown") })), Frame.collect),
})

console.log(JSON.stringify(await Effect.runPromise(result.pipe(Effect.provide(Frame.local))), null, 2))
```

Решите, какие строки оставить и какие поля показать. За строки отвечает фильтр, за набор столбцов — проекция. Поля, по которым вы фильтруете, понадобятся до применения условия.

[Строки и выражения](/foldy/ru/docs/queries.md)

## API в коде

[`Frame.Filter`](/foldy/ru/docs/reference/frame/Frame.Filter.md) · [`expr.gt`](/foldy/ru/docs/reference/frame/expr.gt.md) · [`Frame.fromRows`](/foldy/ru/docs/reference/frame/Frame.fromRows.md) · [`Frame.where`](/foldy/ru/docs/reference/frame/Frame.where.md) · [`expr.isIn`](/foldy/ru/docs/reference/frame/expr.isIn.md) · [`expr.eq`](/foldy/ru/docs/reference/frame/expr.eq.md) · [`Frame.distinct`](/foldy/ru/docs/reference/frame/Frame.distinct.md) · [`Frame.orderBy`](/foldy/ru/docs/reference/frame/Frame.orderBy.md) · [`expr.asc`](/foldy/ru/docs/reference/frame/expr.asc.md) · [`Frame.collect`](/foldy/ru/docs/reference/frame/Frame.collect.md) · [`Frame.summarize`](/foldy/ru/docs/reference/frame/Frame.summarize.md) · [`Frame.nUnique`](/foldy/ru/docs/reference/frame/Frame.nUnique.md) · [`Frame.select`](/foldy/ru/docs/reference/frame/Frame.select.md) · [`expr.fillNull`](/foldy/ru/docs/reference/frame/expr.fillNull.md) · [`Frame.local`](/foldy/ru/docs/reference/frame/Frame.local.md)
