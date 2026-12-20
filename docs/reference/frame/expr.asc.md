# expr.asc

`@foldy/frame` · member

Create an ascending sort key. Smaller values come first.

```ts
import { Frame } from "@foldy/frame"
```

`expr: Frame.Expr<A, P>` · [`Frame.Expr`](/foldy/docs/reference/frame/Frame.Expr.md)

```text
$.x.asc()
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const plan = Frame.fromRows([{ x: null }, { x: 2 }, { x: 1 }]).pipe(
  Frame.orderBy($ => [$.x.asc()]),
)

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Expected output

```json
[{"x":1},{"x":2},{"x":null}]
```

## Behavior

The method returns a key and does no sorting. Supply it to `Frame.orderBy` or to window ordering. Missing values sort last locally in either direction. Normalize optional fields with `expr.fillNull(null)` before ordering. A NaN key gives `Frame.DataViolation` (rule `unordered-sort-key`).

## TypeScript

```ts
(this: Expr<Literal, P>): SortKey<P>
```

## Troubleshooting

- [`unordered-sort-key`](/foldy/docs/troubleshooting/#unordered-sort-key) — A sort key evaluated to NaN. Validate or repair the expression before `Frame.orderBy`.

## See also

- [Rows and expressions](/foldy/docs/queries.md)

- [Which records are running low?](/foldy/docs/examples/frame/shelf.md)
- [Should the catalog be loaded?](/foldy/docs/examples/quality/catalog.md)
- [What was the price at the till?](/foldy/docs/examples/quality/prices-at-sale.md)

[`Frame.SortKey`](/foldy/docs/reference/frame/Frame.SortKey.md) · [`Frame.orderBy`](/foldy/docs/reference/frame/Frame.orderBy.md) · [`Frame.window`](/foldy/docs/reference/frame/Frame.window.md) · [`Frame.Expr`](/foldy/docs/reference/frame/Frame.Expr.md) · [`Literal`](/foldy/docs/reference/frame/adapter/Literal.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/expr.ts#L143)
