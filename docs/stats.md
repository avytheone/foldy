# Statistics at Side B

A **sample** is the set of observations you’re using to answer a question. Start by counting them. Compare the average with the middle value, the **median**. A large difference is a reason to look for unusual observations.

**Mean and median**. Four builds took 2 minutes each. One took 22. How much time should you budget?

- Typical wait → 2 minutes. The middle build took 2 minutes. The median gives a good idea of a typical wait, but no guarantee.
- Machine time → 6 minutes per build. The queue used 30 minutes for 5 builds. The slow one matters when budgeting for the whole queue.

A listening booth would take up a shelf that sells two records per shift. How many extra copies would people buy if they could listen first? During the trial a temporary booth fits in a spare corner. The shelf stays in place on both shifts.

## Start with one number per week

Side B picked two comparable shifts each week and randomly assigned the booth to one. Each number below is **sales with the booth minus sales without it**. A negative number means the booth shift sold fewer copies. The last night was a launch with no matching shift, so its difference is missing. All the data in this story are fictional.

[Open the interactive example](/foldy/docs/stats/#demo-stats)

In your own ESM project, install Stats with Frame and Effect.

```sh
npm install --save-exact effect@4.2.1 @foldy/frame@0.1.0 @foldy/stats@0.1.0
```

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats } from "@foldy/stats"

const gains = [-1, 3, 4, 0, 2, 5, 1, 1, 4, 3, -2, 4, null]
const weeks = Frame.fromRows(gains.map(copies => ({ copies })))

const report = weeks.pipe(Stats.describe({ value: $ => $.copies, maxRows: 13 }))
const result = await Effect.runPromise(report.pipe(Effect.provide(Frame.local)))
console.log(result.n, result.dropped, result.mean, result.median)
```

You get `12 1 2 2.5`. Twelve weeks have a pair, one has been dropped, the mean gain is two copies and the median is two and a half. That's enough to match the old shelf **on average in this sample**. Some weeks lost sales. Before replacing the shelf, [measure the uncertainty](/foldy/docs/mean-tests.md).

If you are new to Foldy, [clone the repository](/foldy/docs/start/#run-repository-examples) and run the complete [pilot](/foldy/docs/examples/stats/pilot.md). It starts with both sales columns, so you can change the calculation.

```sh
bun packages/stats/examples/pilot.ts
```

## Keep the question in the query

`$` gives you expressions for this frame. For example, `value: $ => $.booth.sub($.plain)` computes the gain in the query. Use `Frame.summarize` with `Frame.mean` for one mean per group. Use `Stats` when you need an analysis of the selected sample.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const shifts = Frame.fromRows([
  { busy: true, gains: [3, 0, 5, 4, -2] },
  { busy: false, gains: [-1, 4, 2, 1, 1, 3, 4] },
].flatMap(({ busy, gains }) => gains.map(gain => ({ busy, gain }))))

const report = shifts.pipe(
  Frame.groupBy($ => ({ busy: $.busy })),
  Frame.summarize($ => ({ mean: Frame.mean($.gain), sd: Frame.stdDev($.gain) })),
  Frame.collect,
)
console.log(await Effect.runPromise(report.pipe(Effect.provide(Frame.local))))
```

Both groups in this sample average two more copies. Five complete pairs had at least 30 visitors on the booth shift, seven had fewer. This split describes the sample. It cannot establish how the gain changes with traffic. The standard deviation of the gain is about **2.92** on busy shifts and **1.83** on quieter shifts. It describes variation across weeks. The standard error of the overall mean, **0.64**, describes uncertainty about the mean under independent sampling.

## Reuse an analysis across samples

What is the average price of records in stock? How does price relate to the number of copies left? Define both analyses with [field optics](/foldy/docs/optics.md). You can export them from a separate module and apply them to any frame with the required columns.

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Selection } from "@foldy/frame/selection"
import { Stats } from "@foldy/stats"

const Offer = Schema.Struct({
  price: Schema.NullOr(Schema.Number), copies: Schema.Int,
}).pipe(Selection.withOptics)
const price = Offer.optic($ => $.price)
const copies = Offer.optic("copies")

const available = Selection.where(copies.when(n => n.gt(0))).select(price, copies)
const prices = Stats.describe(price)
const relation = Stats.correlation({ x: price, y: copies })

const catalog = Frame.fromRows([
  { price: 18, copies: 2 }, { price: 20, copies: 1 }, { price: 22, copies: 3 },
  { price: null, copies: 6 }, { price: 40, copies: 0 },
])
const sample = catalog.pipe(Frame.select(available))
const result = Effect.all({ summary: sample.pipe(prices), pair: sample.pipe(relation) })
const { summary, pair } = await Effect.runPromise(result.pipe(Effect.provide(Frame.local)))
console.log(summary.n, summary.dropped, summary.mean, pair.coefficient)
```

The output is `3 1 20 0.5`. Four offers are in stock. One price is missing, so three rows enter the analysis. `dropped` counts only missing observations **after** selection.

For additional options use `Stats.describe({ value: price, missing: "fail" })`. Mix a field with a calculated expression in a pipeline, as in `sample.pipe(Stats.correlation({ x: price, y: $ => $.copies.mul(2) }))`. The [full example](/foldy/docs/examples/stats/offer-prices.md) also uses fields to bootstrap by shop.

## Choose a question

| What do you want to decide? | Start here |
| --- | --- |
| Will eight copies last? | [Distributions, quantiles and simulation](/foldy/docs/distributions.md) |
| Does the booth cover its cost? | [Paired and independent means](/foldy/docs/mean-tests.md) |
| Which playlist keeps a listener longer? | [Group comparisons, ranks and multiple tests](/foldy/docs/groups-and-ranks.md) |
| Does an invitation change the purchase rate? | [Proportions and exact tests](/foldy/docs/proportions.md) |
| Why did one night change the correlation? | [Pearson, Spearman and Kendall](/foldy/docs/correlation.md) |
| How can I train, save and serve a model? | [Model classes, prediction and Layer](/foldy/docs/models.md) |
| How much should we order for 30 visitors? | [Linear regression](/foldy/docs/regression.md) and [count models](/foldy/docs/generalized-models.md) |
| How much should we order using only past sales? | [Time series with @foldy/forecast](/foldy/docs/forecast.md) |
| Which week changed the fit most? | [Influence and residual checks](/foldy/docs/diagnostics.md) |
| How many deliveries took ten days or more? | [Histogram](/foldy/docs/resampling/#count-deliveries-in-a-range) |
| Which albums stand out for in-store listens or online orders? | [Principal component analysis](/foldy/docs/resampling/#compare-several-features) |
| What if days in a week are related? | [Bootstrapping whole weeks](/foldy/docs/resampling/#keep-related-days-together) |

## Know which rows were used

For the frame analyses above, `Stats.describe(frame, options)` and `frame.pipe(Stats.describe(options))` return the same lazy Effect. Provide the executor once at the application boundary. Source requirements and failures remain in the Effect type. Use [Frame.withMaterialized](/foldy/docs/execution.md) for a consistent local snapshot when several analyses share a changing source.

- Selectors project only the required fields. The executor runs that query. The statistical calculation then works on the collected observations in memory. Filter early and pass `maxRows` to guard that boundary. Exceeding it fails with `OutputLimitExceeded` **before** missing values are removed. Omitting it leaves the result unbounded.
- By default a missing selected value drops the whole observation. Pairs and predictor rows stay aligned. Inspect `n` and `dropped`, or choose `missing: "fail"`. A missing value can itself carry information. Removing it cannot fix a biased sample.
- Nonfinite measurements in complete rows give `StatsError`. When present, `StatsError.row` counts from one in the projected input. A string in `StatsError.column` names a role or predictor. Check the type before displaying it, since Bun may supply a numeric source position instead. An evenly spaced time series requires complete observations.

See the [statistics reference](/foldy/docs/stats-api.md) for method-specific assumptions and the [four-source report](/foldy/docs/source-parity.md) for CSV, JSONL and Parquet boundaries.

[Why a record shop? Introduction to the Side B course](/foldy/docs/side-b.md)

## API in this code

[`Frame.fromRows`](/foldy/docs/reference/frame/Frame.fromRows.md) · [`Stats.describe`](/foldy/docs/reference/stats/Stats.describe.md) · [`Frame.local`](/foldy/docs/reference/frame/Frame.local.md) · [`Frame.groupBy`](/foldy/docs/reference/frame/Frame.groupBy.md) · [`Frame.summarize`](/foldy/docs/reference/frame/Frame.summarize.md) · [`Frame.mean`](/foldy/docs/reference/frame/Frame.mean.md) · [`Frame.stdDev`](/foldy/docs/reference/frame/Frame.stdDev.md) · [`Frame.collect`](/foldy/docs/reference/frame/Frame.collect.md) · [`Selection.withOptics`](/foldy/docs/reference/frame/selection/Selection.withOptics.md) · [`Selection.where`](/foldy/docs/reference/frame/selection/Selection.where.md) · [`field.when`](/foldy/docs/reference/frame/field.when.md) · [`expr.gt`](/foldy/docs/reference/frame/expr.gt.md) · [`condition.select`](/foldy/docs/reference/frame/selection/condition.select.md) · [`Stats.correlation`](/foldy/docs/reference/stats/Stats.correlation.md) · [`Frame.select`](/foldy/docs/reference/frame/Frame.select.md)
