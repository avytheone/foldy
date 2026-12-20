# Frame.nUnique

`@foldy/frame` · function

Count distinct scalar values in a group. By default null, undefined and absent fields are skipped.

```ts
import { Frame } from "@foldy/frame"
```

```text
Frame.nUnique($.x, { includeNull: true })
```

Result `Frame.Expr<number, "group">`

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const data = Frame.fromRows([
  { x: 0, y: 1 }, { x: 4, y: 3 }, { x: null, y: 7 },
])
const plan = data.pipe(Frame.summarize($ => ({
  result: Frame.nUnique($.x, { includeNull: true }),
})))

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Expected output

```json
[{"result":3}]
```

## Behavior

Set `includeNull: true` to count all missing values as one category when present. The example would give two with the default. Empty input gives zero. The local executor keeps a set of known values. Objects are invalid (`non-scalar-aggregate-input`).

## TypeScript

```ts
(value: Expr<Literal | undefined>, { includeNull }?: { readonly includeNull?: boolean; }): Expr<number, "group">
```

### Other import paths

- `import type { nUnique } from "@foldy/frame/adapter"` · `typeof nUnique`

## Troubleshooting

- [`non-scalar-aggregate-input`](/foldy/docs/troubleshooting/#non-scalar-aggregate-input) — `Frame.nUnique` needs scalar values. Select the identifier inside the object.

## See also

- [Groups and quantiles](/foldy/docs/aggregation.md)

- [Clean up the catalog](/foldy/docs/examples/frame/catalog.md)

[`Frame.summarize`](/foldy/docs/reference/frame/Frame.summarize.md) · [`Frame.distinct`](/foldy/docs/reference/frame/Frame.distinct.md) · [`Frame.count`](/foldy/docs/reference/frame/Frame.count.md) · [`Frame.Expr`](/foldy/docs/reference/frame/Frame.Expr.md) · [`Literal`](/foldy/docs/reference/frame/adapter/Literal.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/agg.ts#L40)
