# Estimate

`@foldy/stats` · type

`estimate` and the interval are on the response scale. `linearPredictor` and `linkStandardError` are on the link scale. For a logistic regression compare the estimate to a probability threshold.

```ts
import type { Estimate } from "@foldy/stats"
```

## TypeScript

```ts
interface Estimate {
    readonly estimate: number;
    readonly linearPredictor: number;
    readonly linkStandardError: number;
    readonly interval: "mean" | "prediction";
    readonly confidenceInterval: ConfidenceInterval;
}
```

- [`Estimate.estimate`](/foldy/docs/reference/stats/Estimate/#member-estimate) — Conditional mean after the inverse link. Both interval choices use this point estimate.
- [`Estimate.linearPredictor`](/foldy/docs/reference/stats/Estimate/#member-linearPredictor) — Weighted sum before applying the inverse link, including the intercept and any supplied log exposure.
- [`Estimate.linkStandardError`](/foldy/docs/reference/stats/Estimate/#member-linkStandardError) — Standard error used to construct bounds on the link scale. For a future observation it includes residual variation.
- [`Estimate.interval`](/foldy/docs/reference/stats/Estimate/#member-interval) — `mean` targets the conditional mean. `prediction` targets one future observation and requires classical OLS.
- [`Estimate.confidenceInterval`](/foldy/docs/reference/stats/Estimate/#member-confidenceInterval) — Limits transformed to the response scale. They can be asymmetric around the point estimate in a GLM.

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

[`Stats.estimate`](/foldy/docs/reference/stats/Stats.estimate.md) · [`ConfidenceInterval`](/foldy/docs/reference/stats/ConfidenceInterval.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/prediction.ts#L21)
