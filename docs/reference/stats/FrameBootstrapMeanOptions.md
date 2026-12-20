# FrameBootstrapMeanOptions

`@foldy/stats` · type

Select `value` and `clusterBy` as frame expressions or pass field optics to the method. Filtering and missing-row handling precede cluster construction.

```ts
import type { FrameBootstrapMeanOptions } from "@foldy/stats"
```

## TypeScript

```ts
interface FrameBootstrapMeanOptions<A extends object> extends Resampling, SampleOptions {
    readonly value: Selector<A, number>;
    readonly clusterBy: Selector<A, Category>;
}
```

```ts
sampling?: { readonly unit?: "cluster"; readonly order?: "first-appearance"; readonly count?: number; readonly replacement?: true; readonly weight?: "per-row"; }
resamples?: number
random?: { readonly algorithm?: "xorshift32-13-17-5"; readonly seed?: number; readonly integerSampling?: "reject-then-modulo"; }
interval?: { readonly method?: "percentile"; readonly confidence?: number; readonly quantile?: "linear"; }
missing?: "fail" | "drop"
maxRows?: number
```

- [`FrameBootstrapMeanOptions.value`](/foldy/docs/reference/stats/FrameBootstrapMeanOptions/#member-value) — Select the numeric expression whose mean is estimated.
- [`FrameBootstrapMeanOptions.clusterBy`](/foldy/docs/reference/stats/FrameBootstrapMeanOptions/#member-clusterBy) — Select the sampling unit’s key. For repeated measurements of a person, use the person’s identifier.
- [`FrameBootstrapMeanOptions.sampling`](/foldy/docs/reference/stats/FrameBootstrapMeanOptions/#member-sampling) — Sample whole clusters with replacement. Keep first-appearance order and per-row weights. The draw count defaults to the number of clusters. Use a positive safe integer. Its product with the largest cluster size must also be a safe integer.
- [`FrameBootstrapMeanOptions.resamples`](/foldy/docs/reference/stats/FrameBootstrapMeanOptions/#member-resamples) — Number of bootstrap replications from 1 to 4,294,967,295. Default `5000`.
- [`FrameBootstrapMeanOptions.random`](/foldy/docs/reference/stats/FrameBootstrapMeanOptions/#member-random) — A nonzero unsigned 32-bit seed controls the local xorshift32 generator. Preserve row order to reproduce a run. Default `{"seed":1}`.
- [`FrameBootstrapMeanOptions.interval`](/foldy/docs/reference/stats/FrameBootstrapMeanOptions/#member-interval) — Percentile interval with linear interpolation. Confidence lies strictly between 0 and 1. Default `{"confidence":0.95}`.
- [`FrameBootstrapMeanOptions.missing`](/foldy/docs/reference/stats/FrameBootstrapMeanOptions/#member-missing) — By default, drop whole rows with `null` or `undefined` in any selected field before validating the remaining cells. With `fail`, missing values are errors. A retained `NaN` or infinity gives `InvalidObservation`. Default `"drop"`.
- [`FrameBootstrapMeanOptions.maxRows`](/foldy/docs/reference/stats/FrameBootstrapMeanOptions/#member-maxRows) — Nonnegative safe integer limiting input rows before dropping missing observations. Omit for no cap. Exceeding it fails with `Frame.OutputLimitExceeded`.

### Supporting types

```ts
interface Resampling {
    readonly sampling?: {
        readonly unit?: "cluster";
        readonly order?: "first-appearance";
        readonly count?: number;
        readonly replacement?: true;
        readonly weight?: "per-row";
    };
    readonly resamples?: number;
    readonly random?: {
        readonly algorithm?: "xorshift32-13-17-5";
        readonly seed?: number;
        readonly integerSampling?: "reject-then-modulo";
    };
    readonly interval?: {
        readonly method?: "percentile";
        readonly confidence?: number;
        readonly quantile?: "linear";
    };
}
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import {
  Stats, type FrameBootstrapMeanResult, type FrameBootstrapMeanOptions, type Category,
} from "@foldy/stats"

const data = Frame.fromRows<{ a: Category, x: number }>([
  { a: true, x: 1 }, { a: true, x: 3 }, { a: false, x: 5 },
])
const options: FrameBootstrapMeanOptions<Frame.Row<typeof data>> = {
  value: $ => $.x, clusterBy: $ => $.a,
  resamples: 100, random: { seed: 3 },
}
const read = data.pipe(
  Stats.bootstrapMean(options),
  Effect.provide(Frame.local),
)
const result: FrameBootstrapMeanResult = await Effect.runPromise(read)
console.log(JSON.stringify(result))
```

Expected output

```json
{"mean":3,"lower":2,"upper":5,"n":3,"dropped":0,"clusters":2}
```

## Behavior

By default each resample makes as many draws as there are distinct clusters, with replacement. Override the number of draws with a positive `sampling.count`. `resamples` defaults to 5000 and ranges from 1 to 4,294,967,295. Set `interval.confidence` strictly between 0 and 1 (default 0.95). The interval uses linearly interpolated percentiles.

Clusters are indexed in order of first appearance. Keep row order, options and `random.seed` fixed to reproduce the interval. The local xorshift32 generator uses a nonzero unsigned 32-bit seed (default 1), independent of Effect’s Random service.

## See also

- [Histograms, bootstrap and PCA](/foldy/docs/resampling.md)

[`Stats.bootstrapMean`](/foldy/docs/reference/stats/Stats.bootstrapMean.md) · [`SampleOptions`](/foldy/docs/reference/stats/SampleOptions.md) · [`Category`](/foldy/docs/reference/stats/Category.md) · [`Selector`](/foldy/docs/reference/stats/Selector.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/bootstrap.ts#L35)
