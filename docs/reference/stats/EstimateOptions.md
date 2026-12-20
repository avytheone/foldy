# EstimateOptions

`@foldy/stats` · type

Supply exactly the fitted predictor names and finite feature values. `confidence` inherits the fitted level. The default `interval: "mean"` targets the average response. `"prediction"` includes individual noise and requires classical OLS. Invalid combinations give `InvalidArgument`.

```ts
import type { EstimateOptions } from "@foldy/stats"
```

## TypeScript

```ts
interface EstimateOptions<K extends string, F extends Family = Family> {
    readonly predictors: Readonly<Record<K, number>>;
    readonly exposure?: "poisson" extends F ? number : never;
    readonly confidence?: number;
    readonly interval?: "mean" | "prediction";
}
```

- [`EstimateOptions.predictors`](/foldy/docs/reference/stats/EstimateOptions/#member-predictors) — Supply one finite value for each named predictor in the fit.
- [`EstimateOptions.exposure`](/foldy/docs/reference/stats/EstimateOptions/#member-exposure) — For a Poisson fit, use a positive exposure in training units. Omission requests a single unit.
- [`EstimateOptions.confidence`](/foldy/docs/reference/stats/EstimateOptions/#member-confidence) — Omit to inherit the fit’s confidence level. An override must lie strictly between 0 and 1.
- [`EstimateOptions.interval`](/foldy/docs/reference/stats/EstimateOptions/#member-interval) — Estimate the mean response. Select `prediction` for an individual future observation under classical OLS. Default `"mean"`.

### Supporting types

```ts
type Family = "gaussian" | "binomial" | "poisson";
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

## See also

- [Statistical models](/foldy/docs/statistical-models.md)

[`Stats.estimate`](/foldy/docs/reference/stats/Stats.estimate.md) · [`RegressionFit`](/foldy/docs/reference/stats/RegressionFit.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/prediction.ts#L12)
