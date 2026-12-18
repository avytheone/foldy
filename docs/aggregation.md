# Groups and quantiles

A **group** collects rows with the same key. An **aggregate** turns their values into one answer, such as a count, sum or average. First decide what one output row should stand for.

**Grouping**. Three failed builds came from projects A, A and B. What should the dashboard count?

- All builds → 3 failures. One count tells the on-call engineer how much work is waiting.
- By project → A → 2 · B → 1. Each project gets a separate count. You can now route work to two teams.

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

Both shares count receipts. To answer a question about **copies**, sum units instead. The confirmed member bought two of the four copies, so the confirmed share by volume is 50%. [Compare with Orbit](/foldy/docs/examples/frame/groups.md).

## Missing values and empty groups

- `Frame.countWhere` counts true predicates. `Frame.nUnique` counts distinct values and skips nulls unless `includeNull: true`.
- `sum`, `mean`, `min`, `max` and `quantile` skip nulls, include zero and return `null` if no value is known. A global summary over empty input produces one row with a count of zero. Grouped empty input produces no rows.
- `Frame.weightedMean($.price, { weight: $.units })` gives each copy equal weight. Missing pairs and zero weights contribute nothing. A negative weight with a known value fails. No positive weight gives `null`.

Sums and means require finite inputs. Minima, maxima and quantiles reject `NaN`. Linear interpolation across opposite infinities fails with `DataViolation`. Bad quantile options fail at [plan validation](/foldy/docs/execution.md) even for an empty table.

## Measure spread and association

Two systems can have the same average and very different wait times. **Standard deviation** measures how far values tend to scatter around the mean, in the same units as the measurements. **Variance** measures that spread in squared units and gives large deviations extra weight.

**Variance and standard deviation**. Two sensors average 10 ms. How predictable is the next reading?

- 9, 10, 11 ms → 1 ms. The sample standard deviation is small. Every reading is close to the mean.
- 1, 10, 19 ms → 9 ms. The sample standard deviation is nine times larger. The same average hides much wider swings.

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

The local reducers keep running sums and products without storing the rows. For p-values, rank methods or a matrix with one common sample, use [Stats.correlation](/foldy/docs/correlation.md).

## Estimate a delivery date

How much time should you allow for 95% of requests to finish? Sort the durations and look up the **95th percentile** (p95). A cutoff for a chosen fraction is called a **quantile**. The median marks the halfway point. A higher percentile tells you more about long waits.

**Median and quantiles**. Five builds took 1, 2, 3, 4 and 20 minutes. How long should you expect to wait?

- Median → 3 minutes. The middle build took three minutes. The very slow build barely affects this figure.
- 75th percentile → 4 minutes. With linear interpolation this falls on the fourth build. Four of the five finished within this time.
- Maximum → 20 minutes. This covers every build observed so far. The next one could still take longer.

Four known shipments took 2, 4, 10 and 20 days. A fifth has no arrival date. Which lead time covered at least 90% of the observed shipments?

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const days = Frame.fromValues([2, 4, null, 10, 20])
const p90 = Frame.quantile(days, 0.9, { method: "nearestRank", empty: "null" })
console.log(await Effect.runPromise(p90.pipe(Effect.provide(Frame.local))))
```

[Run both methods](/foldy/docs/examples/frame/quantile.md). `nearestRank` takes the observed value at one-based rank `max(1, ceil(p × n))`. The fourth value is **20**. `linear` uses zero-based position `(n − 1) × p`, here 2.7. Interpolating from 10 to 20 gives **17**, a useful estimate that only three shipments actually met.

Use `Frame.series(shipments, $ => $.days)` for a column and `Frame.quantile($.days, 0.9, { method: "linear" })` inside a summary for each supplier. The probability must be finite and between 0 and 1 inclusive.

In ordinary Float64 mode, nearest rank compares on the CDF scale. For example, 0.28 selects observation 7 of 25 even though multiplying first would give 7.000000000000001. [Exact mode](/foldy/docs/arithmetic.md) uses the precise binary value of the probability.

[Why a record shop? Introduction to the Side B course](/foldy/docs/side-b.md)

## API in this code

[`Frame.fromRows`](/foldy/docs/reference/frame/Frame.fromRows.md) · [`Frame.groupBy`](/foldy/docs/reference/frame/Frame.groupBy.md) · [`Frame.summarize`](/foldy/docs/reference/frame/Frame.summarize.md) · [`Frame.count`](/foldy/docs/reference/frame/Frame.count.md) · [`Frame.sum`](/foldy/docs/reference/frame/Frame.sum.md) · [`Frame.share`](/foldy/docs/reference/frame/Frame.share.md) · [`Frame.ratio`](/foldy/docs/reference/frame/Frame.ratio.md) · [`Frame.countWhere`](/foldy/docs/reference/frame/Frame.countWhere.md) · [`Frame.collect`](/foldy/docs/reference/frame/Frame.collect.md) · [`Frame.local`](/foldy/docs/reference/frame/Frame.local.md) · [`Frame.variance`](/foldy/docs/reference/frame/Frame.variance.md) · [`Frame.stdDev`](/foldy/docs/reference/frame/Frame.stdDev.md) · [`Frame.covariance`](/foldy/docs/reference/frame/Frame.covariance.md) · [`Frame.correlation`](/foldy/docs/reference/frame/Frame.correlation.md) · [`Frame.fromValues`](/foldy/docs/reference/frame/Frame.fromValues.md) · [`Frame.quantile`](/foldy/docs/reference/frame/Frame.quantile.md)
