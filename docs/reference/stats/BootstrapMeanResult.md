# BootstrapMeanResult

`@foldy/stats` · type

The observed row mean and the two percentile bounds of the resampled means. A single observed cluster yields a degenerate interval.

```ts
import type { BootstrapMeanResult } from "@foldy/stats"
```

## TypeScript

```ts
interface BootstrapMeanResult {
    readonly mean: number;
    readonly lower: number;
    readonly upper: number;
}
```

- [`BootstrapMeanResult.mean`](/foldy/docs/reference/stats/BootstrapMeanResult/#member-mean) — Arithmetic mean of the observations in the sample. Each retained row has equal weight.
- [`BootstrapMeanResult.lower`](/foldy/docs/reference/stats/BootstrapMeanResult/#member-lower) — Lower percentile of the resampled means. Each draw keeps together the rows in a cluster.
- [`BootstrapMeanResult.upper`](/foldy/docs/reference/stats/BootstrapMeanResult/#member-upper) — Upper percentile of the same means. Keep the seed and row order to reproduce both endpoints.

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

## See also

- [Histograms, bootstrap and PCA](/foldy/docs/resampling.md)

[`Stats.bootstrapMean`](/foldy/docs/reference/stats/Stats.bootstrapMean.md) · [`FrameBootstrapMeanResult`](/foldy/docs/reference/stats/FrameBootstrapMeanResult.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/bootstrap.ts#L44)
