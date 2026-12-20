# BootstrapMeanOptions

`@foldy/stats` · type

Read a finite value and a string or finite numeric cluster key directly from each array row. Missing or invalid observations fail the calculation.

```ts
import type { BootstrapMeanOptions } from "@foldy/stats"
```

## TypeScript

```ts
interface BootstrapMeanOptions<Row extends object> extends Resampling {
    readonly value: (row: Row) => number;
    readonly clusterBy: (row: Row) => string | number;
}
```

```ts
sampling?: { readonly unit?: "cluster"; readonly order?: "first-appearance"; readonly count?: number; readonly replacement?: true; readonly weight?: "per-row"; }
resamples?: number
random?: { readonly algorithm?: "xorshift32-13-17-5"; readonly seed?: number; readonly integerSampling?: "reject-then-modulo"; }
interval?: { readonly method?: "percentile"; readonly confidence?: number; readonly quantile?: "linear"; }
```

- [`BootstrapMeanOptions.value`](/foldy/docs/reference/stats/BootstrapMeanOptions/#member-value) — Read a finite value from each row.
- [`BootstrapMeanOptions.clusterBy`](/foldy/docs/reference/stats/BootstrapMeanOptions/#member-clusterBy) — Rows with this key are drawn together. Use a unique key per row for independent draws.
- [`BootstrapMeanOptions.sampling`](/foldy/docs/reference/stats/BootstrapMeanOptions/#member-sampling) — Sample whole clusters with replacement. Keep first-appearance order and per-row weights. The draw count defaults to the number of clusters. Use a positive safe integer. Its product with the largest cluster size must also be a safe integer.
- [`BootstrapMeanOptions.resamples`](/foldy/docs/reference/stats/BootstrapMeanOptions/#member-resamples) — Number of bootstrap replications from 1 to 4,294,967,295. Default `5000`.
- [`BootstrapMeanOptions.random`](/foldy/docs/reference/stats/BootstrapMeanOptions/#member-random) — A nonzero unsigned 32-bit seed controls the local xorshift32 generator. Preserve row order to reproduce a run. Default `{"seed":1}`.
- [`BootstrapMeanOptions.interval`](/foldy/docs/reference/stats/BootstrapMeanOptions/#member-interval) — Percentile interval with linear interpolation. Confidence lies strictly between 0 and 1. Default `{"confidence":0.95}`.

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
import { Stats, type BootstrapMeanOptions, type BootstrapMeanResult } from "@foldy/stats"

type Row = { a: number, x: number }
const rows: Row[] = [{ a: 1, x: 1 }, { a: 1, x: 3 }, { a: 2, x: 5 }]
const options: BootstrapMeanOptions<Row> = {
  value: row => row.x, clusterBy: row => row.a,
  resamples: 100, random: { seed: 3 },
}
const result: BootstrapMeanResult =
  await Effect.runPromise(Stats.bootstrapMean(rows, options))
console.log(JSON.stringify(result))
```

Expected output

```json
{"mean":3,"lower":2,"upper":5}
```

## Behavior

By default each resample makes as many draws as there are distinct clusters, with replacement. Override the number of draws with a positive `sampling.count`. `resamples` defaults to 5000 and ranges from 1 to 4,294,967,295. Set `interval.confidence` strictly between 0 and 1 (default 0.95). The interval uses linearly interpolated percentiles.

Clusters are indexed in order of first appearance. Keep row order, options and `random.seed` fixed to reproduce the interval. The local xorshift32 generator uses a nonzero unsigned 32-bit seed (default 1), independent of Effect’s Random service.

## See also

- [Histograms, bootstrap and PCA](/foldy/docs/resampling.md)

[`Stats.bootstrapMean`](/foldy/docs/reference/stats/Stats.bootstrapMean.md) · [`FrameBootstrapMeanOptions`](/foldy/docs/reference/stats/FrameBootstrapMeanOptions.md) · [`BootstrapMeanResult`](/foldy/docs/reference/stats/BootstrapMeanResult.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/bootstrap.ts#L30)
