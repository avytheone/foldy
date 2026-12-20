# GlmOptions

`@foldy/stats` · type

`family` determines the response domain, link function and availability of an exposure column. The model includes an intercept by default.

```ts
import type { GlmOptions } from "@foldy/stats"
```

## TypeScript

```ts
type GlmOptions<A extends object, K extends string, F extends GlmFamily = GlmFamily> = ModelOptions<A, K> & GlmSettings<F> & Outcome<A>[F];
```

```ts
predictors: NumericColumns<A, K>
intercept?: boolean
confidence?: number
missing?: "fail" | "drop"
maxRows?: number
family: F
maxIterations?: number
tolerance?: number
response: Selector<A, number | boolean> | Selector<A, number>
exposure?: Selector<A, number>
```

- [`GlmOptions.missing`](/foldy/docs/reference/stats/GlmOptions/#member-missing) — By default, drop whole rows with `null` or `undefined` in any selected field before validating the remaining cells. With `fail`, missing values are errors. A retained `NaN` or infinity gives `InvalidObservation`. Default `"drop"`.
- [`GlmOptions.maxRows`](/foldy/docs/reference/stats/GlmOptions/#member-maxRows) — Nonnegative safe integer limiting input rows before dropping missing observations. Omit for no cap. Exceeding it fails with `Frame.OutputLimitExceeded`.
- [`GlmOptions.predictors`](/foldy/docs/reference/stats/GlmOptions/#member-predictors) — Give each numeric predictor a name. Reuse the same names at prediction time.
- [`GlmOptions.intercept`](/foldy/docs/reference/stats/GlmOptions/#member-intercept) — Set `false` to fix the intercept at zero. With all predictors at zero, OLS then predicts 0, logistic regression predicts a probability of 0.5 and Poisson regression predicts a count equal to the exposure (1 if omitted). Default `true`.
- [`GlmOptions.confidence`](/foldy/docs/reference/stats/GlmOptions/#member-confidence) — Confidence level strictly between 0 and 1. Default `0.95`.
- [`GlmOptions.family`](/foldy/docs/reference/stats/GlmOptions/#member-family) — Use `binomial` for a binary outcome or `poisson` for counts.
- [`GlmOptions.response`](/foldy/docs/reference/stats/GlmOptions/#member-response) — Select 0/1 or a boolean for a binary outcome. A count must be a nonnegative safe integer.
- [`GlmOptions.exposure`](/foldy/docs/reference/stats/GlmOptions/#member-exposure) — Poisson only. Positive amount of time or population at risk. The log exposure enters the linear predictor with coefficient 1.
- [`GlmOptions.maxIterations`](/foldy/docs/reference/stats/GlmOptions/#member-maxIterations) — Maximum fitting iterations, a positive safe integer. Failure to converge gives `NoConvergence`. Default `100`.
- [`GlmOptions.tolerance`](/foldy/docs/reference/stats/GlmOptions/#member-tolerance) — Convergence threshold strictly between 0 and 1. Default `1e-10`.

### Supporting types

```ts
type GlmSettings<F extends GlmFamily> = {
    readonly family: F;
    readonly maxIterations?: number;
    readonly tolerance?: number;
};
```

```ts
type Outcome<A extends object> = {
    readonly binomial: {
        readonly family: "binomial";
        readonly response: Selector<A, number | boolean>;
        readonly exposure?: never;
    };
    readonly poisson: {
        readonly family: "poisson";
        readonly response: Selector<A, number>;
        readonly exposure?: Selector<A, number>;
    };
};
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type GlmFit, type GlmOptions, type GlmFamily } from "@foldy/stats"

const data = Frame.fromRows([
  { x: 1, y: 3 }, { x: 2, y: 4 },
  { x: 3, y: 6 }, { x: 4, y: 9 },
])
type Row = Frame.Row<typeof data>
const family = "poisson" satisfies GlmFamily
const options: GlmOptions<Row, "size", typeof family> = {
  family, response: $ => $.y,
  predictors: $ => ({ size: $.x }),
}
const read = data.pipe(
  Stats.glm(options),
  Effect.provide(Frame.local),
)
const result: GlmFit<Row, "size", typeof family> = await Effect.runPromise(read)
console.log(JSON.stringify([result.family, result.n, result.hasExposure]))
```

Expected output

```json
["poisson",4,false]
```

## Behavior

`"binomial"` uses the logit link for a boolean or 0/1 response. `"poisson"` uses the log link for nonnegative safe integer counts. Only Poisson accepts a positive `exposure`, whose logarithm enters as an offset.

Iteratively reweighted least squares defaults to `maxIterations: 100` and `tolerance: 1e-10`. Use a positive safe integer and a tolerance strictly between 0 and 1. For `NoConvergence` inspect separation and predictor scales before increasing the iteration budget.

## See also

- [Counts and probabilities](/foldy/docs/generalized-models.md)

[`Stats.glm`](/foldy/docs/reference/stats/Stats.glm.md) · [`GlmFamily`](/foldy/docs/reference/stats/GlmFamily.md) · [`ModelOptions`](/foldy/docs/reference/stats/adapter/ModelOptions.md) · [`Selector`](/foldy/docs/reference/stats/Selector.md) · [`NumericColumns`](/foldy/docs/reference/stats/NumericColumns.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/regression.ts#L35)
