# Stats.estimate

`@foldy/stats` · function

Compute a response and interval for one explicit feature vector. The Effect uses the fitted parameters directly, with no frame or executor.

```ts
import { Stats } from "@foldy/stats"
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type EstimateOptions, type Estimate } from "@foldy/stats"

const data = Frame.fromRows([
  { x: 1, y: 3 }, { x: 2, y: 4 },
  { x: 3, y: 6 }, { x: 4, y: 9 },
])
const fit = await Effect.runPromise(data.pipe(
  Stats.ols({ response: $ => $.y, predictors: $ => ({ size: $.x }) }),
  Effect.provide(Frame.local),
))
const at: EstimateOptions<"size", "gaussian"> = {
  predictors: { size: 5 }, interval: "prediction",
}
const point: Estimate = await Effect.runPromise(Stats.estimate(fit, at))
console.log(JSON.stringify([point.interval, Number(point.estimate.toFixed(2))]))
```

Expected output

```json
["prediction",10.5]
```

## Behavior

Supply exactly the fitted predictor names and finite feature values. `confidence` inherits the fitted level. The default `interval: "mean"` targets the average response. `"prediction"` includes individual noise and requires classical OLS. Invalid combinations give `InvalidArgument`.

Use the keys of `fit.coefficients`, even when the original fields had other names. For Poisson the exposure defaults to one unit. Supply a positive value in the training units for a total.

## TypeScript

```ts
<A extends object, K extends string, F extends Family>(fit: RegressionFit<A, K> & { readonly family: F; }, options: EstimateOptions<NoInfer<K>, NoInfer<F>>): Effect<Estimate, StatsError, never>
```

### Supporting types

```ts
type Family = "gaussian" | "binomial" | "poisson";
```

### Other import paths

- `import type { estimate } from "@foldy/stats/adapter"` · `typeof estimate`

## See also

- [Statistical models](/foldy/docs/statistical-models.md)

- [Invite a visitor to listen](/foldy/docs/examples/stats/invitations.md)
- [Plan for 30 visitors](/foldy/docs/examples/stats/forecast.md)
- [Revisit the order quantity](/foldy/docs/examples/stats/count-forecast.md)

[`EstimateOptions`](/foldy/docs/reference/stats/EstimateOptions.md) · [`Estimate`](/foldy/docs/reference/stats/Estimate.md) · [`Stats.predict`](/foldy/docs/reference/stats/Stats.predict.md) · [`RegressionFit`](/foldy/docs/reference/stats/RegressionFit.md) · [`StatsError`](/foldy/docs/reference/stats/StatsError.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/prediction.ts#L29)
