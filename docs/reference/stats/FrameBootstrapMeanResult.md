# FrameBootstrapMeanResult

`@foldy/stats` · type

The frame result also counts distinct clusters among the `n` complete observations. Report this count alongside the interval. Many rows may come from only a few independent units.

```ts
import type { FrameBootstrapMeanResult } from "@foldy/stats"
```

## TypeScript

```ts
interface FrameBootstrapMeanResult extends BootstrapMeanResult, SampleSize {
    readonly clusters: number;
}
```

```ts
mean: number
lower: number
upper: number
n: number
dropped: number
```

- [`FrameBootstrapMeanResult.n`](/foldy/docs/reference/stats/FrameBootstrapMeanResult/#member-n) — Number of rows retained for this calculation.
- [`FrameBootstrapMeanResult.dropped`](/foldy/docs/reference/stats/FrameBootstrapMeanResult/#member-dropped) — Rows skipped for missing values in the selected columns. Rows removed by earlier query steps never enter this count.
- [`FrameBootstrapMeanResult.mean`](/foldy/docs/reference/stats/FrameBootstrapMeanResult/#member-mean) — Arithmetic mean of the observations in the sample. Each retained row has equal weight.
- [`FrameBootstrapMeanResult.lower`](/foldy/docs/reference/stats/FrameBootstrapMeanResult/#member-lower) — Lower percentile of the resampled means. Each draw keeps together the rows in a cluster.
- [`FrameBootstrapMeanResult.upper`](/foldy/docs/reference/stats/FrameBootstrapMeanResult/#member-upper) — Upper percentile of the same means. Keep the seed and row order to reproduce both endpoints.
- [`FrameBootstrapMeanResult.clusters`](/foldy/docs/reference/stats/FrameBootstrapMeanResult/#member-clusters) — Number of different cluster keys retained. This is the default number of cluster draws in a replicate.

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

## See also

- [Histograms, bootstrap and PCA](/foldy/docs/resampling.md)

[`Stats.bootstrapMean`](/foldy/docs/reference/stats/Stats.bootstrapMean.md) · [`BootstrapMeanResult`](/foldy/docs/reference/stats/BootstrapMeanResult.md) · [`SampleSize`](/foldy/docs/reference/stats/SampleSize.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/bootstrap.ts#L40)
