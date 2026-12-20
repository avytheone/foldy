# EmpiricalDistribution

`@foldy/stats` · type

`cdf(x)` counts the fraction at or below x and `survival(x)` the fraction strictly above it. Ties move together. Both return NaN at NaN.

```ts
import type { EmpiricalDistribution } from "@foldy/stats"
```

## TypeScript

```ts
interface EmpiricalDistribution extends SampleSize {
    readonly cdf: (x: number) => number;
    readonly survival: (x: number) => number;
    readonly quantile: (p: number) => Effect.Effect<number, StatsError>;
}
```

```ts
n: number
dropped: number
```

- [`EmpiricalDistribution.n`](/foldy/docs/reference/stats/EmpiricalDistribution/#member-n) — Number of rows retained for this calculation.
- [`EmpiricalDistribution.dropped`](/foldy/docs/reference/stats/EmpiricalDistribution/#member-dropped) — Rows skipped for missing values in the selected columns. Rows removed by earlier query steps never enter this count.
- [`EmpiricalDistribution.cdf`](/foldy/docs/reference/stats/EmpiricalDistribution/#member-cdf) — Fraction at or below `x`, including every tied value. Returns NaN at NaN.
- [`EmpiricalDistribution.survival`](/foldy/docs/reference/stats/EmpiricalDistribution/#member-survival) — Fraction strictly above `x`. With ties at `x`, none of those observations count.
- [`EmpiricalDistribution.quantile`](/foldy/docs/reference/stats/EmpiricalDistribution/#member-quantile) — Return an Effect selecting an observed value, with no interpolation. The endpoints 0 and 1 return the minimum and maximum. Outside [0, 1] expect `StatsError`.

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type EmpiricalDistribution } from "@foldy/stats"

const data = Frame.fromRows([{ x: 2 }, { x: 8 }])
const read = data.pipe(
  Stats.empirical({ value: $ => $.x }),
  Effect.provide(Frame.local),
)
const result: EmpiricalDistribution = await Effect.runPromise(read)
console.log(JSON.stringify([result.cdf(2), result.survival(2), await Effect.runPromise(result.quantile(0.5))]))
```

Expected output

```json
[0.5,0.5,2]
```

## Behavior

`quantile(p)` returns an Effect. For p in [0, 1] it picks the first observed value whose cumulative frequency reaches p. The endpoints give the extremes. An invalid probability yields `StatsError`.

## See also

- [Demand and distributions](/foldy/docs/distributions.md)

[`Stats.empirical`](/foldy/docs/reference/stats/Stats.empirical.md) · [`Stats.describe`](/foldy/docs/reference/stats/Stats.describe.md) · [`ProbabilityDistribution`](/foldy/docs/reference/stats/ProbabilityDistribution.md) · [`SampleSize`](/foldy/docs/reference/stats/SampleSize.md) · [`StatsError`](/foldy/docs/reference/stats/StatsError.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/descriptive.ts#L54)
