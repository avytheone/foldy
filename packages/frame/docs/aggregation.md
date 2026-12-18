# Groups and quantiles

A **group** collects rows with the same key. An **aggregate** turns their values into one answer, such as a count, sum or average. First decide what one output row should stand for.

<!-- idea:groups -->

Relay appeared on three receipts. Four copies changed hands. One receipt belonged to a club member and another lost its membership flag. What share did members buy?

## Choose what to count

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const sales = Frame.fromRows([
  { title: "Relay", units: 2, member: true },
  { title: "Relay", units: 1, member: null },
  { title: "Relay", units: 1, member: false },
])

const report = sales.pipe(
  Frame.groupBy($ => ({ title: $.title })),
  Frame.summarize($ => ({
    receipts: Frame.count(),
    copies: Frame.sum($.units),
    amongKnown: Frame.share($.member),
    amongAll: Frame.ratio(Frame.countWhere($.member), Frame.count()),
  })),
)
console.table(await Effect.runPromise(Frame.collect(report).pipe(Effect.provide(Frame.local))))
```

`groupBy` picks the keys. `summarize` returns one row per key. A group has many input rows, so each output expression must say how to combine their values.

| Column | Relay | Why |
| --- | ---: | --- |
| `receipts` | 3 | `count` counts rows. |
| `copies` | 4 | `Frame.sum` adds the sizes of the sales. |
| `amongKnown` | 0.5 | One of two known flags is true. |
| `amongAll` | ⅓ | One confirmed member among three receipts. |

Both shares count receipts. To answer a question about **copies**, sum units instead. The confirmed member bought two of the four copies, so the confirmed share by volume is 50%. [Compare with Orbit](../examples/groups.ts).

## Missing values and empty groups

- `Frame.countWhere` counts true predicates. `Frame.nUnique` counts distinct values and skips nulls unless `includeNull: true`.
- `sum`, `mean`, `min`, `max` and `quantile` skip nulls, include zero and return `null` if no value is known. A global summary over empty input produces one row with a count of zero. Grouped empty input produces no rows.
- `Frame.weightedMean($.price, { weight: $.units })` gives each copy equal weight. Missing pairs and zero weights contribute nothing. A negative weight with a known value fails. No positive weight gives `null`.

Sums and means require finite inputs. Minima, maxima and quantiles reject `NaN`. Linear interpolation across opposite infinities fails with `DataViolation`. Bad quantile options fail at [plan validation](execution.md) even for an empty table.

## Measure spread and association

Two systems can have the same average and very different wait times. **Standard deviation** measures how far values tend to scatter around the mean, in the same units as the measurements. **Variance** measures that spread in squared units and gives large deviations extra weight.

<!-- idea:spread -->

How much do listening counts vary? Are shifts with more plays also the ones with more sales? Put both questions in one summary, even if some observations are incomplete.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const shifts = Frame.fromRows([
  { room: "A", plays: 1, sales: 6 },
  { room: "A", plays: null, sales: 100 },
  { room: "A", plays: 2, sales: 4 },
  { room: "A", plays: 3, sales: null },
])
const report = shifts.pipe(
  Frame.groupBy($ => ({ room: $.room })),
  Frame.summarize($ => ({
    variance: Frame.variance($.plays),
    sd: Frame.stdDev($.plays),
    covariance: Frame.covariance($.plays, $.sales),
    r: Frame.correlation($.plays, $.sales),
  })),
  Frame.collect,
)
console.log(await Effect.runPromise(report.pipe(Effect.provide(Frame.local))))
```

The three known play counts are 1, 2 and 3. Their sample variance and standard deviation are both **1**. Only (1, 6) and (2, 4) are complete pairs. Covariance and Pearson correlation both equal **−1** here. Two pairs illustrate the arithmetic and cannot support an inference about the shop.

Variance, standard deviation and covariance divide by `n - ddof`. Supply `{ ddof: 0 }` for a population or keep the sample default of 1. When `n ≤ ddof` the result is `null`. A constant column or fewer than two pairs gives a null correlation. A nonfinite participating value gives `DataViolation`.

A column declared as `sales?: number` works directly in these aggregates. They skip absent fields, `undefined` and `null`. A missing value on either side excludes the whole pair from covariance and correlation. A sale count of zero is still an observation.

The local reducers keep running sums and products without storing the rows. For p-values, rank methods or a matrix with one common sample, use [Stats.correlation](../../stats/docs/correlation.md).

## Estimate a delivery date

How much time should you allow for 95% of requests to finish? Sort the durations and look up the **95th percentile** (p95). A cutoff for a chosen fraction is called a **quantile**. The median marks the halfway point. A higher percentile tells you more about long waits.

<!-- idea:quantile -->

Four known shipments took 2, 4, 10 and 20 days. A fifth has no arrival date. Which lead time covered at least 90% of the observed shipments?

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const days = Frame.fromValues([2, 4, null, 10, 20])
const p90 = Frame.quantile(days, 0.9, { method: "nearestRank", empty: "null" })
console.log(await Effect.runPromise(p90.pipe(Effect.provide(Frame.local))))
```

[Run both methods](../examples/quantile.ts). `nearestRank` takes the observed value at one-based rank `max(1, ceil(p × n))`. The fourth value is **20**. `linear` uses zero-based position `(n − 1) × p`, here 2.7. Interpolating from 10 to 20 gives **17**, a useful estimate that only three shipments actually met.

Use `Frame.series(shipments, $ => $.days)` for a column and `Frame.quantile($.days, 0.9, { method: "linear" })` inside a summary for each supplier. The probability must be finite and between 0 and 1 inclusive.

In ordinary Float64 mode, nearest rank compares on the CDF scale. For example, 0.28 selects observation 7 of 25 even though multiplying first would give 7.000000000000001. [Exact mode](arithmetic.md) uses the precise binary value of the probability.

[Why a record shop? Introduction to the Side B course](side-b.md)
