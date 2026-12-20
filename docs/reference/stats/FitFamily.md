# FitFamily

`@foldy/stats` · type

Names accepted by the maximum-likelihood estimator. The constructor collection also includes laws without built-in estimators.

```ts
import type { FitFamily } from "@foldy/stats"
```

## TypeScript

```ts
type FitFamily = keyof Parameters;
```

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

`normal` accepts finite numbers. `logNormal`, `gamma` and `weibull` require positive values, `exponential` accepts zero too. `beta` needs values strictly between 0 and 1. Use nonnegative safe integer counts for `poisson`, 0/1 or booleans for `bernoulli`. For Poisson the fitted mean must also be at most 100,000,000 or the law constructor gives `InvalidArgument`.

## See also

- [Demand and distributions](/foldy/docs/distributions.md)

[`Stats.fitDistribution`](/foldy/docs/reference/stats/Stats.fitDistribution.md) · [`FitDistributionOptions`](/foldy/docs/reference/stats/FitDistributionOptions.md) · [`Distribution`](/foldy/docs/reference/stats/Distribution.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/fitting.ts#L21)
