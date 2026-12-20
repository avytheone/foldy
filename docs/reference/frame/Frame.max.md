# Frame.max

`@foldy/frame` · function

Keep the greatest known value. To repeat it beside each input row, use a whole-partition window.

```ts
import { Frame } from "@foldy/frame"
```

```text
Frame.max($.x)
```

Result `Frame.Expr<Exclude<A, undefined> | null, "group">`

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const data = Frame.fromRows([
  { x: 0, y: 1 }, { x: 4, y: 3 }, { x: null, y: 7 },
])
const plan = data.pipe(Frame.summarize($ => ({
  result: Frame.max($.x),
})))

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Expected output

```json
[{"result":4}]
```

## Behavior

The result has the ordered value type plus null. Missing values are skipped. Empty or all-missing input gives null. NaN makes the comparison undefined and fails with `Frame.DataViolation` (rule `unordered-aggregate-input`).

## TypeScript

```ts
<A extends Ordered | null | undefined>(value: Expr<A>): Expr<Exclude<A, undefined> | null, "group">
```

### Supporting types

```ts
type Ordered = number | bigint | string;
```

### Other import paths

- `import type { max } from "@foldy/frame/adapter"` · `typeof max`

## Troubleshooting

- [`unordered-aggregate-input`](/foldy/docs/troubleshooting/#unordered-aggregate-input) — An ordered reduction encountered NaN. Check the sort domain before computing extremes or quantiles.

## See also

- [Groups and quantiles](/foldy/docs/aggregation.md)

[`Frame.summarize`](/foldy/docs/reference/frame/Frame.summarize.md) · [`Frame.min`](/foldy/docs/reference/frame/Frame.min.md) · [`Frame.window`](/foldy/docs/reference/frame/Frame.window.md) · [`Frame.Expr`](/foldy/docs/reference/frame/Frame.Expr.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/agg.ts#L89)
