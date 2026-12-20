# DistributionFit

`@foldy/stats` · type

A result discriminated by `family`. Narrow it before reading family-specific `parameters` or calling `distribution.pmf` or `distribution.pdf`.

```ts
import type { DistributionFit } from "@foldy/stats"
```

## TypeScript

```ts
type DistributionFit<F extends FitFamily = FitFamily> = {
    [K in F]: SampleSize & {
        readonly family: K;
        readonly distribution: K extends "poisson" | "bernoulli" ? DiscreteDistribution : ContinuousDistribution;
        readonly parameters: Parameters[K];
        readonly logLikelihood: number;
        readonly aic: number;
        readonly bic: number;
    };
}[F];
```

```ts
n: number
dropped: number
family: F
distribution: F extends "bernoulli" | "poisson" ? DiscreteDistribution : ContinuousDistribution
parameters: Parameters[F]
logLikelihood: number
aic: number
bic: number
```

- [`DistributionFit.n`](/foldy/docs/reference/stats/DistributionFit/#member-n) — Number of rows retained for this calculation.
- [`DistributionFit.dropped`](/foldy/docs/reference/stats/DistributionFit/#member-dropped) — Rows skipped for missing values in the selected columns. Rows removed by earlier query steps never enter this count.
- [`DistributionFit.logLikelihood`](/foldy/docs/reference/stats/DistributionFit/#member-logLikelihood) — Total log likelihood at the fitted parameters. Compare fits on the same observations, response scale and likelihood basis.
- [`DistributionFit.aic`](/foldy/docs/reference/stats/DistributionFit/#member-aic) — Akaike criterion, `2k − 2 log L` for k parameters. Lower is preferred among comparable fits.
- [`DistributionFit.bic`](/foldy/docs/reference/stats/DistributionFit/#member-bic) — Bayesian information criterion, `k log n − 2 log L`. Its penalty per parameter increases with sample size.
- [`DistributionFit.family`](/foldy/docs/reference/stats/DistributionFit/#member-family) — Chosen distribution family. Narrow on this tag to read family-specific parameters.
- [`DistributionFit.parameters`](/foldy/docs/reference/stats/DistributionFit/#member-parameters) — Named fitted quantities. Check the names before passing them on. Gamma uses `rate` and Weibull uses `scale`.
- [`DistributionFit.distribution`](/foldy/docs/reference/stats/DistributionFit/#member-distribution) — A usable law with these parameters, for probabilities, quantiles and draws. Predictions from it treat the parameter estimates as fixed.

### Supporting types

```ts
interface Parameters {
    normal: {
        readonly mean: number;
        readonly stdDev: number;
    };
    logNormal: {
        readonly meanLog: number;
        readonly stdDevLog: number;
    };
    exponential: {
        readonly rate: number;
    };
    gamma: {
        readonly shape: number;
        readonly rate: number;
    };
    beta: {
        readonly alpha: number;
        readonly beta: number;
    };
    weibull: {
        readonly shape: number;
        readonly scale: number;
    };
    poisson: {
        readonly rate: number;
    };
    bernoulli: {
        readonly probability: number;
    };
}
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import {
  Stats, type DistributionFit, type FitDistributionOptions, type FitFamily,
} from "@foldy/stats"

const data = Frame.fromRows([{ ok: true }, { ok: false }])
const family = "bernoulli" satisfies FitFamily
const options: FitDistributionOptions<Frame.Row<typeof data>, typeof family> = { family, value: $ => $.ok }
const read = data.pipe(
  Stats.fitDistribution(options),
  Effect.provide(Frame.local),
)
const result: DistributionFit<typeof family> = await Effect.runPromise(read)
console.log(JSON.stringify(result.parameters))
```

Expected output

```json
{"probability":0.5}
```

## Behavior

Compare AIC or BIC on the same observations, measurement scale and likelihood basis. Smaller values favor the corresponding fit under that criterion. Neither verifies the tail assumptions.

## See also

- [Demand and distributions](/foldy/docs/distributions.md)

[`Stats.fitDistribution`](/foldy/docs/reference/stats/Stats.fitDistribution.md) · [`FitFamily`](/foldy/docs/reference/stats/FitFamily.md) · [`ContinuousDistribution`](/foldy/docs/reference/stats/ContinuousDistribution.md) · [`DiscreteDistribution`](/foldy/docs/reference/stats/DiscreteDistribution.md) · [`SampleSize`](/foldy/docs/reference/stats/SampleSize.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/fitting.ts#L26)
