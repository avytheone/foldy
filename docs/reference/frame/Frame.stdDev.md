# Frame.stdDev

`@foldy/frame` · function

Return the square root of the variance, in the same units as the input.

```ts
import { Frame } from "@foldy/frame"
```

```text
Frame.stdDev($.x, { ddof: 0 })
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
  result: Frame.stdDev($.x, { ddof: 0 }),
})))

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Expected output

```json
[{"result":2}]
```

## Behavior

The default `ddof` is 1. Use 0 for a population. With `n` known observations the divisor is `n - ddof`. If `n ≤ ddof` the result is null. A negative, fractional or unsafe `ddof` gives `Frame.InvalidPlan` even before any row is read.

Zero participates. Null, undefined and absent fields are skipped. No known observations, including an empty global input, gives null. A nonfinite participating number fails with `Frame.DataViolation` (rule `non-finite-aggregate-input`).

## TypeScript

```ts
(value: Expr<Measurement>, { ddof }?: VarianceOptions): Expr<Numeric, "group">
```

### Supporting types

```ts
type Measurement = Numeric | undefined;
```

```ts
type Numeric = number | null;
```

### Other import paths

- `import type { stdDev } from "@foldy/frame/adapter"` · `typeof stdDev`

## Troubleshooting

- [`non-finite-aggregate-input`](/foldy/docs/troubleshooting/#non-finite-aggregate-input) — A reduction requiring finite numbers received NaN or infinity. Check participating cells and generated features.

## See also

- [Groups and quantiles](/foldy/docs/aggregation.md)

- [A booth takes the place of a shelf](/foldy/docs/examples/stats/pilot.md)

[`Frame.summarize`](/foldy/docs/reference/frame/Frame.summarize.md) · [`Frame.variance`](/foldy/docs/reference/frame/Frame.variance.md) · [`Frame.VarianceOptions`](/foldy/docs/reference/frame/Frame.VarianceOptions.md) · [`Frame.Expr`](/foldy/docs/reference/frame/Frame.Expr.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/agg.ts#L67)
