# Frame.sum

`@foldy/frame` · function

Add the known numbers in the group. Retain the distinction between no observations and a total of zero.

```ts
import { Frame } from "@foldy/frame"
```

```text
Frame.sum($.x)
```

Result `Frame.Expr<number | null, "group">`

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const data = Frame.fromRows([
  { x: 0, y: 1 }, { x: 4, y: 3 }, { x: null, y: 7 },
])
const plan = data.pipe(Frame.summarize($ => ({
  result: Frame.sum($.x),
})))

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Expected output

```json
[{"result":4}]
```

## Behavior

Zero participates. Null, undefined and absent fields are skipped. No known observations, including an empty global input, gives null. A nonfinite participating number fails with `Frame.DataViolation` (rule `non-finite-aggregate-input`).

The local accumulator sums finite binary64 inputs in integer units before rounding the result. This can differ from repeatedly adding JavaScript numbers.

## TypeScript

```ts
(value: Expr<Measurement>): Expr<Numeric, "group">
```

### Supporting types

```ts
type Measurement = Numeric | undefined;
```

```ts
type Numeric = number | null;
```

### Other import paths

- `import type { sum } from "@foldy/frame/adapter"` · `typeof sum`

## Troubleshooting

- [`non-finite-aggregate-input`](/foldy/docs/troubleshooting/#non-finite-aggregate-input) — A reduction requiring finite numbers received NaN or infinity. Check participating cells and generated features.

## See also

- [Groups and quantiles](/foldy/docs/aggregation.md)

- [How much will the order cost?](/foldy/docs/examples/frame/restock.md)
- [What share of sales came from members?](/foldy/docs/examples/frame/groups.md)
- [Separate web and shop sales](/foldy/docs/examples/frame/pivot.md)

[`Frame.summarize`](/foldy/docs/reference/frame/Frame.summarize.md) · [`Frame.mean`](/foldy/docs/reference/frame/Frame.mean.md) · [`Frame.countWhere`](/foldy/docs/reference/frame/Frame.countWhere.md) · [`Frame.Expr`](/foldy/docs/reference/frame/Frame.Expr.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/agg.ts#L52)
