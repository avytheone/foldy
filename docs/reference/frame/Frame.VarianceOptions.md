# Frame.VarianceOptions

`@foldy/frame` · type

Choose the denominator of variance, standard deviation or covariance.

```ts
import type { Frame } from "@foldy/frame"
```

`Frame.VarianceOptions`

## TypeScript

```ts
interface VarianceOptions {
    readonly ddof?: number;
}
```

- [`Frame.VarianceOptions.ddof`](/foldy/docs/reference/frame/Frame.VarianceOptions/#member-ddof) — Subtract this nonnegative safe integer from the observation count in the denominator. Use 0 for the observed population. Default `1`.

### Other import paths

- `import type { VarianceOptions } from "@foldy/frame/adapter"` · `VarianceOptions`

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const options: Frame.VarianceOptions = { ddof: 0 }
const plan = Frame.fromRows([{ x: 0 }, { x: 4 }]).pipe(
  Frame.summarize($ => ({ variance: Frame.variance($.x, options) })),
)

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Expected output

```json
[{"variance":4}]
```

## Behavior

The default `ddof` is 1. Use 0 for a population. With `n` known observations the divisor is `n - ddof`. If `n ≤ ddof` the result is null. A negative, fractional or unsafe `ddof` gives `Frame.InvalidPlan` even before any row is read.

## See also

- [Groups and quantiles](/foldy/docs/aggregation.md)

[`Frame.variance`](/foldy/docs/reference/frame/Frame.variance.md) · [`Frame.stdDev`](/foldy/docs/reference/frame/Frame.stdDev.md) · [`Frame.covariance`](/foldy/docs/reference/frame/Frame.covariance.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/agg.ts#L13)
