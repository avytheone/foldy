# Frame.weightedMean

`@foldy/frame` · function

Compute the sum of value times weight divided by the total participating weight.

```ts
import { Frame } from "@foldy/frame"
```

```text
Frame.weightedMean($.x, { weight: $.y })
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
  result: Frame.weightedMean($.x, { weight: $.y }),
})))

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Expected output

```json
[{"result":3}]
```

## Behavior

Missing pairs and zero weights are ignored. Without a positive weight the result is null. In the example the last weight of seven is excluded too, so the divisor is four. Local execution only.

A negative weight paired with a known value gives `negative-weight`. Other nonfinite participating inputs give `non-finite-aggregate-input`. Both are `Frame.DataViolation` failures.

## TypeScript

```ts
(value: Expr<Measurement>, options: { readonly weight: Expr<Measurement>; }): Expr<Numeric, "group">
```

### Supporting types

```ts
type Measurement = Numeric | undefined;
```

```ts
type Numeric = number | null;
```

### Other import paths

- `import type { weightedMean } from "@foldy/frame/adapter"` · `typeof weightedMean`

## Troubleshooting

- [`negative-weight`](/foldy/docs/troubleshooting/#negative-weight) — `Frame.weightedMean` encountered a negative weight. Check units and the interpretation of weights.
- [`non-finite-aggregate-input`](/foldy/docs/troubleshooting/#non-finite-aggregate-input) — A reduction requiring finite numbers received NaN or infinity. Check participating cells and generated features.

## See also

- [Groups and quantiles](/foldy/docs/aggregation.md)

[`Frame.summarize`](/foldy/docs/reference/frame/Frame.summarize.md) · [`Frame.mean`](/foldy/docs/reference/frame/Frame.mean.md) · [`Frame.sum`](/foldy/docs/reference/frame/Frame.sum.md) · [`Frame.ratio`](/foldy/docs/reference/frame/Frame.ratio.md) · [`Frame.Expr`](/foldy/docs/reference/frame/Frame.Expr.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/agg.ts#L94)
