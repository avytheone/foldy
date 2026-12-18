# Clean up the catalog

Three titles are available. One known label covers two of them. The third gets an explicit fallback for display.

[Setup](/foldy/docs/start.md). Run from the repository root.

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

Decide which rows to keep and which fields to show. A filter handles the first question. A projection builds the result columns. Keep any fields needed for filtering until the filter has run.

[Rows and expressions](/foldy/docs/queries.md)

## API in this code

[`Frame.Filter`](/foldy/docs/reference/frame/Frame.Filter.md) · [`expr.gt`](/foldy/docs/reference/frame/expr.gt.md) · [`Frame.fromRows`](/foldy/docs/reference/frame/Frame.fromRows.md) · [`Frame.where`](/foldy/docs/reference/frame/Frame.where.md) · [`expr.isIn`](/foldy/docs/reference/frame/expr.isIn.md) · [`expr.eq`](/foldy/docs/reference/frame/expr.eq.md) · [`Frame.distinct`](/foldy/docs/reference/frame/Frame.distinct.md) · [`Frame.orderBy`](/foldy/docs/reference/frame/Frame.orderBy.md) · [`expr.asc`](/foldy/docs/reference/frame/expr.asc.md) · [`Frame.collect`](/foldy/docs/reference/frame/Frame.collect.md) · [`Frame.summarize`](/foldy/docs/reference/frame/Frame.summarize.md) · [`Frame.nUnique`](/foldy/docs/reference/frame/Frame.nUnique.md) · [`Frame.select`](/foldy/docs/reference/frame/Frame.select.md) · [`expr.fillNull`](/foldy/docs/reference/frame/expr.fillNull.md) · [`Frame.local`](/foldy/docs/reference/frame/Frame.local.md)
