# Foldy — effective data science

Foldy is a set of TypeScript libraries built on Effect. Write typed queries over CSV and Parquet, test hypotheses and forecast demand.

[Get started](/foldy/docs/start.md) · [Why Foldy?](/foldy/docs/why-foldy.md)

## Install from npm

Experimental public preview. Breaking changes are possible before 1.0.

Use the same version for all Foldy packages in a project.

[Release notes](https://github.com/avytheone/foldy/releases/tag/v0.1.0)

```sh
npm init --yes
npm pkg set type=module
npm install --save-exact effect@4.2.1 @foldy/frame@0.1.0
npm install --save-exact @foldy/stats@0.1.0 @foldy/forecast@0.1.0
```

Run the commands above in an empty directory. Save each program below in its own file there. Run it with Node.js 24 or Bun. The sample data are fictional.

## Queries · How many visits in that hour?

Each bar covers one hour on one day. Choose an hour to add up the seven readings marked by dots, one for each day of the week.

```ts
import { Frame } from "@foldy/frame"
import { Effect } from "effect"

const visits = [
  42, 26, 15, 11, 12, 21, 48, 85, 128, 162, 175, 149,
  123, 108, 116, 128, 169, 210, 248, 229, 193, 139, 91, 62,
]
const week = [90, 100, 95, 105, 120, 80, 70]
const traffic = Frame.fromRows(week.flatMap((percent, day) =>
  visits.map((n, hour) => ({
    day, hour, count: Math.round(n * percent / 100),
  })),
))

const byHour = (hour: number) => traffic.pipe(
  Frame.where($ => $.hour.eq(hour)),
  Frame.summarize($ => ({ visits: Frame.sum($.count) })),
  Frame.collect,
  Effect.provide(Frame.local),
)

const hour = 18
const [total] = await Effect.runPromise(byHour(hour))
console.log(total?.visits)
```

```json
1637
```

`where` keeps 7 of 168 rows. After `summarize`, TypeScript sees only `visits: number | null`. Try `hour = 24` in the copied program. No rows match, so `sum` returns `null`.

[Group and summarize rows](/foldy/docs/group-report.md) · [`Frame.where`](/foldy/docs/reference/frame/Frame.where.md)

## Statistics · How often is a response late?

Suppose response times follow a normal distribution with mean 200 ms and standard deviation 30 ms. The shaded tail gives the probability of exceeding your limit.

```ts
import { Distribution } from "@foldy/stats"
import { Effect } from "effect"

const mean = 200
const stdDev = 30
const latency = await Effect.runPromise(
  Distribution.normal({ mean, stdDev }),
)

const ms = 225
const probability = latency.survival(ms)
console.log(Number((100 * probability).toFixed(2)))
```

```json
20.23
```

The front curve determines the result. The curves behind it have less spread. The calculation includes the entire tail, even beyond the edge of the plot.

[Explore distributions](/foldy/docs/distributions.md) · [`Distribution.normal`](/foldy/docs/reference/stats/Distribution.normal.md)

## Models · How long will a transfer take?

The dots show nine measurements. The orange line estimates mean transfer time with five clients connected. Choose a file size to move the diamond.

```ts
import { Frame } from "@foldy/frame"
import { Stats } from "@foldy/stats"
import { Effect } from "effect"

const timings = Frame.fromRows([
  { kb: 100, clients: 1, ms: 42 }, { kb: 100, clients: 5, ms: 63 },
  { kb: 100, clients: 9, ms: 97 }, { kb: 300, clients: 1, ms: 62 },
  { kb: 300, clients: 5, ms: 138 }, { kb: 300, clients: 9, ms: 205 },
  { kb: 500, clients: 1, ms: 87 }, { kb: 500, clients: 5, ms: 213 },
  { kb: 500, clients: 9, ms: 348 },
])

const fit = await Effect.runPromise(timings.pipe(
  Stats.ols({
    response: $ => $.ms,
    predictors: $ => ({ kb: $.kb, load: $.kb.mul($.clients) }),
  }),
  Effect.provide(Frame.local),
))

const estimate = (kb: number, clients: number) =>
  Stats.estimate(fit, { predictors: { kb, load: kb * clients } })

const kb = 360
const point = await Effect.runPromise(estimate(kb, 5))
console.log(Math.round(point.estimate))
```

```json
162
```

The second predictor multiplies size by the number of clients. That lets the time per extra kilobyte vary with load. An individual transfer can take longer than the estimated mean.

[Fit and save a model](/foldy/docs/fit-and-save.md) · [`Stats.ols`](/foldy/docs/reference/stats/Stats.ols.md)

## Forecasts · How many orders should we expect?

Start with 25 daily order counts. Drift extends the average daily change from the last observation. Choose a day ahead to see the estimate and its 80% prediction interval.

```ts
import { Frame } from "@foldy/frame"
import { Forecast } from "@foldy/forecast"
import { Effect, Schema } from "effect"

const orders = [
  38, 46, 54, 49, 46, 51, 60, 54, 53, 56, 64, 69, 65,
  58, 66, 63, 69, 78, 88, 84, 71, 77, 82, 91, 93,
]
const history = Frame.fromRows(orders.map((count, day) => ({ day, count })))

class Demand extends Forecast.Drift("Demand", {
  version: 1,
  requires: { day: Schema.Int, count: Schema.Int },
  time: $ => $.day,
  value: $ => $.count,
}) {}

const demand = await Effect.runPromise(
  Demand.fit(history).pipe(Effect.provide(Frame.local)),
)
const predict = (horizon: number) => demand.predict({
  horizon, confidence: 0.8,
}).pipe(Effect.flatMap(Frame.collect), Effect.provide(Frame.local))

const horizon = 7
const days = await Effect.runPromise(predict(horizon))
const { prediction, lower, upper } = days[horizon - 1]!
console.log([prediction, lower, upper].map(
  n => n === null ? null : Math.round(n),
))
```

```json
[109,84,134]
```

The output gives the forecast and both bounds for one day, rounded for display. Check coverage on past data with the original `lower` and `upper`.

[Test a forecast on past days](/foldy/docs/evaluate-forecast.md) · [`Forecast.Drift`](/foldy/docs/reference/forecast/Forecast.Drift.md)

## Four sources, one query

Compute each day’s share of purchases with more than five records. All four sources yield the same row type.

```ts
type Row = {
  shop: string
  week: string
  day: string
  units: number | null
}
```

- [Rows](/foldy/docs/thinking-in-frames.md) — `Frame.fromRows` → `Frame.local`. `Frame<Row, never, never>`. Use typed objects in a test. With no schema, the source trusts those objects. It adds no decoding errors or service requirements.
- [CSV](/foldy/docs/csv.md) — `Source.csv` → `Frame.local`. `Frame<Row, SourceError | RecordError, FileSystem.FileSystem>`. The file reader needs a file system. Effect Schema turns text into a number or null. A bad cell gives a RecordError with the source and record number.
- [JSON Lines](/foldy/docs/io.md) — `Source.jsonl` → `Frame.local`. `Frame<Row, SourceError | RecordError, FileSystem.FileSystem>`. Read one JSON value per line. The file reader needs a file system. The schema accepts numeric counts and null. A quoted number fails this check.
- [Parquet](/foldy/docs/polars.md) — `Parquet.scan` → `Polars.layerReadOnly`. `Frame<Row, never, never>`. Check column types and nulls before declaring the scan. Both never arguments describe the source. Polars can still fail when it opens the file or executes the plan.

[Compare the results](/foldy/docs/source-parity.md)

## Two prices for one record?

A left join keeps titles with a missing price. A many-to-one join checks uniqueness on the right. Two prices for Relay fail with DataViolation (duplicate-join-key).

[Run the three cases](/foldy/docs/examples/frame/join.md)

## From estimates to decisions

### Will eight be enough?

Suppose demand follows a Poisson distribution with an average of 6 copies per shift. With 8 in stock, the chance of more orders than copies is 15.3%.

[Choose a stock level](/foldy/docs/distributions.md)

### Replace a shelf?

A permanent listening booth would cost two sales per shift in shelf space. In 12 pairs of shifts the trial booth gained 2 on average. The 95% confidence interval of 0.59 to 3.41 spans the break-even point.

[Test a different target](/foldy/docs/mean-tests.md)

### Which forecast wins?

Compare 9 models on the same seven weeks. Holt–Winters has the lowest mean absolute error per day. For weekly totals, ARIMA wins. Pick the metric that matches the order you place.

[Replay past orders](/foldy/docs/backtesting.md)

## Try a different price

Fit a model once on six shifts. Effect Atom updates the forecast as the inputs change. The estimates alone cannot establish a causal effect.

Use Sales.Fitted to encode the version and fitted parameters as JSON. Restore the model in Sales.Current and try a price of 20. At 25 and 35 visitors you get the same estimates as before, 6.04 and 8.29. [sales.ts](/foldy/docs/examples/stats/sales.md)

[Run a shift](/foldy/docs/examples/stats/what-if.md) · [Save a model](/foldy/docs/fit-and-save.md)

## Choose a package

Start with `@foldy/frame` and `effect` for arrays and streams. Sorting can buffer the whole input. A profile tracks distinct values in each selected column. Training keeps the selected observations in memory.

[Set limits](/foldy/docs/large-inputs.md) · [Compare with pandas, Polars and SQL](/foldy/docs/other-dataframes.md)

- [`@foldy/frame`](/foldy/docs/thinking-in-frames.md) — Build typed queries. Join tables, compare snapshots and stream the result. [Window functions](/foldy/docs/examples/frame/window.md)
- [`@foldy/io`](/foldy/docs/io.md) — Validate CSV and JSON Lines with Effect Schema. Declare Parquet inputs and outputs. [Convert a file](/foldy/docs/examples/io/convert.md)
- [`@foldy/polars`](/foldy/docs/polars.md) — Run supported queries on local Parquet files with the native Polars engine. [Write Parquet](/foldy/docs/examples/polars/write-parquet.md)
- [`@foldy/quality`](/foldy/docs/quality.md) — Count missing values and duplicates. Compare profiles and decide whether to accept a batch. [Check a catalog](/foldy/docs/examples/quality/catalog.md)
- [`@foldy/stats`](/foldy/docs/statistical-computations.md) — Summarize samples, test hypotheses, estimate intervals and fit regression models. [Check a model](/foldy/docs/examples/stats/holdout.md)
- [`@foldy/forecast`](/foldy/docs/evaluate-forecast.md) — Forecast regular time series. Compare nine methods on past observations. [Compare forecasts](/foldy/docs/examples/forecast/backtest.md)

## Explore Foldy

- [Get started](/foldy/docs/start.md) — Install Foldy from npm and read your first two rows.
- [Concepts](/foldy/docs/concepts.md) — Follow a row from its source to a result. See how each step changes the type, how plans run and when errors surface.
- [Guides](/foldy/docs/guides.md) — Pick a task. Each guide includes the inputs, the code to run and a way to check the answer.
- [Learn · Side B](/foldy/docs/side-b.md) — Run a record shop. Work out what to order, evaluate an experiment and make a forecast from daily sales.
- [API reference](/foldy/docs/reference.md) — Look up an operation, type or error by name. Compare related methods and check the requirements of each executor.
- [Examples](/foldy/docs/examples.md) — Find a runnable TypeScript program by package, method or question.

- [llms.txt](/foldy/llms.txt)
- [API index](/foldy/api/index.json)
- [TypeScript](/foldy/api/signatures.json)
