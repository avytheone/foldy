# Description

`@foldy/stats` · type

A numerical summary. `iqr` is Q3 minus Q1. `mad` is the unscaled median absolute deviation from the median. `standardError` divides the standard deviation by √n.

```ts
import type { Description } from "@foldy/stats"
```

## TypeScript

```ts
interface Description extends SampleSize {
    readonly mean: number;
    readonly variance: number | null;
    readonly stdDev: number | null;
    readonly standardError: number | null;
    readonly min: number;
    readonly q1: number;
    readonly median: number;
    readonly q3: number;
    readonly max: number;
    readonly iqr: number;
    readonly mad: number;
    readonly skewness: number | null;
    readonly excessKurtosis: number | null;
}
```

```ts
n: number
dropped: number
```

- [`Description.n`](/foldy/docs/reference/stats/Description/#member-n) — Number of rows retained for this calculation.
- [`Description.dropped`](/foldy/docs/reference/stats/Description/#member-dropped) — Rows skipped for missing values in the selected columns. Rows removed by earlier query steps never enter this count.
- [`Description.mean`](/foldy/docs/reference/stats/Description/#member-mean) — Arithmetic mean of the observations in the sample. Each retained row has equal weight.
- [`Description.min`](/foldy/docs/reference/stats/Description/#member-min) — Smallest retained value.
- [`Description.q1`](/foldy/docs/reference/stats/Description/#member-q1) — 25th percentile. Foldy interpolates at zero-based position `0.25 × (n − 1)` in the sorted sample.
- [`Description.median`](/foldy/docs/reference/stats/Description/#member-median) — Middle of the ordered sample. For an even sample size, the average of the two central values.
- [`Description.q3`](/foldy/docs/reference/stats/Description/#member-q3) — 75th percentile, interpolated in the same way as `q1`.
- [`Description.max`](/foldy/docs/reference/stats/Description/#member-max) — Largest retained value. Comparing it with `q3` helps spot a long upper tail.
- [`Description.iqr`](/foldy/docs/reference/stats/Description/#member-iqr) — Interquartile range, `q3 − q1`. Measures the width of the middle half of the sample.
- [`Description.mad`](/foldy/docs/reference/stats/Description/#member-mad) — Median of the absolute distances to the median. Foldy returns the raw value without the normal-consistency factor.
- [`Description.variance`](/foldy/docs/reference/stats/Description/#member-variance) — Sum of squared deviations from the mean divided by `n − ddof`. Squared measurement units. `null` if `n ≤ ddof`.
- [`Description.stdDev`](/foldy/docs/reference/stats/Description/#member-stdDev) — Standard deviation of individual observations, in the original units. `null` if `n ≤ ddof`.
- [`Description.standardError`](/foldy/docs/reference/stats/Description/#member-standardError) — `stdDev / √n` or `null` when the spread is unavailable. This estimates uncertainty in the mean for independent observations. Repeated readings from the same unit can make it too small.
- [`Description.skewness`](/foldy/docs/reference/stats/Description/#member-skewness) — Adjusted Fisher–Pearson skewness. A positive value suggests a longer right tail. `null` for fewer than three observations or zero spread.
- [`Description.excessKurtosis`](/foldy/docs/reference/stats/Description/#member-excessKurtosis) — Bias-corrected Fisher excess. The normal reference is zero. `null` for fewer than four observations or zero spread.

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type Description, type DescribeOptions } from "@foldy/stats"

const data = Frame.fromRows([{ x: 1 }, { x: null }, { x: 5 }])
const settings: DescribeOptions = { ddof: 1 }
const read = data.pipe(
  Stats.describe({ value: $ => $.x, ...settings }),
  Effect.provide(Frame.local),
)
const result: Description = await Effect.runPromise(read)
console.log(JSON.stringify({ n: result.n, mean: result.mean, variance: result.variance }))
```

Expected output

```json
{"n":2,"mean":3,"variance":8}
```

## Behavior

Adjusted skewness requires at least three observations, adjusted excess kurtosis at least four. Both are null when spread is zero.

## See also

- [Describe a sample with missing readings](/foldy/docs/describe-sample.md)

[`Stats.describe`](/foldy/docs/reference/stats/Stats.describe.md) · [`DescribeOptions`](/foldy/docs/reference/stats/DescribeOptions.md) · [`SampleSize`](/foldy/docs/reference/stats/SampleSize.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/descriptive.ts#L7)
