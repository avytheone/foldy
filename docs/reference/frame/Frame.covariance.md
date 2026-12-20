# Frame.covariance

`@foldy/frame` · function

Measure joint variation by averaging products of centered observations with the chosen degrees of freedom.

```ts
import { Frame } from "@foldy/frame"
```

```text
Frame.covariance($.x, $.y)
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
  result: Frame.covariance($.x, $.y),
})))

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Expected output

```json
[{"result":4}]
```

## Behavior

Keep only complete pairs. A missing field on either side removes the pair from both means. Empty or all-incomplete input yields null. A nonfinite participating number causes `Frame.DataViolation`. These are aggregate expressions. Use a separate projection to manipulate the result as a row.

The default `ddof` is 1. Use 0 for a population. With `n` known observations the divisor is `n - ddof`. If `n ≤ ddof` the result is null. A negative, fractional or unsafe `ddof` gives `Frame.InvalidPlan` even before any row is read.

## TypeScript

```ts
(x: Expr<Measurement>, y: Expr<Measurement>, { ddof }?: VarianceOptions): Expr<Numeric, "group">
```

### Supporting types

```ts
type Measurement = Numeric | undefined;
```

```ts
type Numeric = number | null;
```

### Other import paths

- `import type { covariance } from "@foldy/frame/adapter"` · `typeof covariance`

## See also

- [Groups and quantiles](/foldy/docs/aggregation.md)

[`Frame.summarize`](/foldy/docs/reference/frame/Frame.summarize.md) · [`Frame.correlation`](/foldy/docs/reference/frame/Frame.correlation.md) · [`Frame.VarianceOptions`](/foldy/docs/reference/frame/Frame.VarianceOptions.md) · [`Stats.covarianceMatrix`](/foldy/docs/reference/stats/Stats.covarianceMatrix.md) · [`Frame.Expr`](/foldy/docs/reference/frame/Frame.Expr.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/agg.ts#L72)
