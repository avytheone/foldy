# <img src="packages/www/public/mark.svg" width="32" height="32" alt="" /> Foldy — effective data science.

An open ecosystem for data engineering, scientific computing, and decision making. Built on [Effect](https://effect.website/), designed for humans and AI agents.

**Typed. Composable. Reproducible. Reactive.**

> **All Foldy packages are experimental and unstable until 1.0.0.** APIs and behavior may change at any time without notice.

[Website](https://avytheone.github.io/foldy/) · [Documentation](https://avytheone.github.io/foldy/docs/) · [Examples](https://avytheone.github.io/foldy/docs/examples/) · [API reference](https://avytheone.github.io/foldy/docs/reference/) · [llms.txt](https://avytheone.github.io/foldy/llms.txt) · [На русском](README.ru.md)

[Quick start](https://avytheone.github.io/foldy/docs/start/) · [Concepts](https://avytheone.github.io/foldy/docs/concepts/) · [Task guides](https://avytheone.github.io/foldy/docs/guides/) · [Side B course](https://avytheone.github.io/foldy/docs/side-b/) · [Signatures and examples for agents](https://avytheone.github.io/foldy/api/signatures.json)

| Explore | Guide | Runnable example |
| --- | --- | --- |
| [`@foldy/frame`](#foldyframe) | [Typed queries and streams](https://avytheone.github.io/foldy/docs/thinking-in-frames/) | [Summarize groups](https://avytheone.github.io/foldy/docs/examples/frame/groups/) |
| [`@foldy/io`](#foldyio) | [CSV and JSON Lines with Schema](https://avytheone.github.io/foldy/docs/io/) · [Parquet](https://avytheone.github.io/foldy/docs/parquet/) | [Convert JSONL to CSV](https://avytheone.github.io/foldy/docs/examples/io/convert/) |
| [`@foldy/polars`](#foldypolars) | [Native Parquet queries](https://avytheone.github.io/foldy/docs/polars/) | [Write a Parquet report](https://avytheone.github.io/foldy/docs/examples/polars/write-parquet/) |
| [`@foldy/stats`](#foldystats) | [Distributions, tests and intervals](https://avytheone.github.io/foldy/docs/stats-api/) | [Estimate stockout risk](https://avytheone.github.io/foldy/docs/examples/stats/stock-risk/) |
| [`@foldy/forecast`](#foldyforecast) | [Time series and seasonality](https://avytheone.github.io/foldy/docs/forecast/) | [Compare nine models](https://avytheone.github.io/foldy/docs/examples/forecast/backtest/) |
| [Models](#models) | [Training, persistence and prediction](https://avytheone.github.io/foldy/docs/fit-and-save/) | [Measure prediction error](https://avytheone.github.io/foldy/docs/examples/stats/holdout/) |
| [Effect](#effect) | [Effect Atom and Reactivity](https://avytheone.github.io/foldy/docs/reactivity/) | [Update a forecast without refitting](https://avytheone.github.io/foldy/docs/examples/stats/what-if/) |

## [`@foldy/frame`](packages/frame/)

One import from the package covers the whole query. [`Frame.derive`](https://avytheone.github.io/foldy/docs/reference/frame/Frame.derive/) computes each receipt’s total. [`Frame.groupBy`](https://avytheone.github.io/foldy/docs/reference/frame/Frame.groupBy/) groups sales by title so `Frame.summarize` can total them.

```ts
import { Frame } from "@foldy/frame"
import { Effect } from "effect"

const sales = Frame.fromRows([
  { title: "Relay", units: 2, cents: 1200 },
  { title: "Orbit", units: 1, cents: 1400 },
  { title: "Relay", units: 1, cents: 1200 },
])

const totals = sales.pipe(
  Frame.where($ => $.units.gt(0)),
  Frame.derive($ => ({ revenue: $.units.mul($.cents) })),
  Frame.groupBy($ => ({ title: $.title })),
  Frame.summarize($ => ({ cents: Frame.sum($.revenue) })),
  Frame.orderBy($ => [$.cents.desc()]),
  Frame.collect,
)

console.table(await Effect.runPromise(totals.pipe(Effect.provide(Frame.local))))
```

Relay earned 3,600 cents and Orbit earned 1,400. TypeScript infers the columns available at each step.

| Guide | Capabilities · [API](https://avytheone.github.io/foldy/docs/reference/frame/Frame.fromRows/) | Examples |
| --- | --- | --- |
| [First query](https://avytheone.github.io/foldy/docs/start/) | Typed rows, filters and sorting | [shelf.ts](https://avytheone.github.io/foldy/docs/examples/frame/shelf/) |
| [Selection](https://avytheone.github.io/foldy/docs/queries/) | Projections, nulls, positions and labels | [catalog.ts](https://avytheone.github.io/foldy/docs/examples/frame/catalog/) · [indexing.ts](https://avytheone.github.io/foldy/docs/examples/frame/indexing/) |
| [Field optics](https://avytheone.github.io/foldy/docs/optics/) | Get a field from a schema, reuse a selection and update matching values | [optics.ts](https://avytheone.github.io/foldy/docs/examples/frame/optics/) |
| [Summaries](https://avytheone.github.io/foldy/docs/aggregation/) | Groups, weighted means, variance and quantiles | [groups.ts](https://avytheone.github.io/foldy/docs/examples/frame/groups/) · [quantile.ts](https://avytheone.github.io/foldy/docs/examples/frame/quantile/) |
| [Joins and changes](https://avytheone.github.io/foldy/docs/combine/) | Cardinality checks, concatenation, deduplication and diffs | [join.ts](https://avytheone.github.io/foldy/docs/examples/frame/join/) · [concat.ts](https://avytheone.github.io/foldy/docs/examples/frame/concat/) · [delivery.ts](https://avytheone.github.io/foldy/docs/examples/frame/delivery/) |
| [Windows](https://avytheone.github.io/foldy/docs/window/) | Ordered lag and partition maximum | [window.ts](https://avytheone.github.io/foldy/docs/examples/frame/window/) |
| [Reshaping](https://avytheone.github.io/foldy/docs/reshape/) | Pivot and unpivot with typed column names | [pivot.ts](https://avytheone.github.io/foldy/docs/examples/frame/pivot/) |
| [Precision](https://avytheone.github.io/foldy/docs/arithmetic/) | Float64 and exact rational arithmetic | [royalties.ts](https://avytheone.github.io/foldy/docs/examples/frame/royalties/) |
| [Snapshots](https://avytheone.github.io/foldy/docs/execution/) | Share one read across several queries | [snapshot.ts](https://avytheone.github.io/foldy/docs/examples/frame/snapshot/) |
| [Streaming](https://avytheone.github.io/foldy/docs/results/) | Preview, bounded collection and typed failures | [stream.ts](https://avytheone.github.io/foldy/docs/examples/frame/stream/) |
| [Adapters](https://avytheone.github.io/foldy/docs/adapters/) | Custom executors, capability checks and export controls | [executors.ts](https://avytheone.github.io/foldy/docs/examples/frame/executors/) · [executor-errors.ts](https://avytheone.github.io/foldy/docs/examples/frame/executor-errors/) |

## [`@foldy/io`](packages/io/)

| Guide | Capabilities · [API](https://avytheone.github.io/foldy/docs/api/#Source.csv) | Examples |
| --- | --- | --- |
| [CSV](https://avytheone.github.io/foldy/docs/csv/) | Headers, quoted fields and Schema decoding | [csv-report.ts](https://avytheone.github.io/foldy/docs/examples/io/csv-report/) |
| [JSON Lines](https://avytheone.github.io/foldy/docs/io/) | Streaming validation with record and line numbers | [jsonl-report.ts](https://avytheone.github.io/foldy/docs/examples/io/jsonl-report/) |
| [Output](https://avytheone.github.io/foldy/docs/destinations/) | Encode CSV or JSONL to files and byte sinks | [bytes.ts](https://avytheone.github.io/foldy/docs/examples/io/bytes/) · [convert.ts](https://avytheone.github.io/foldy/docs/examples/io/convert/) |
| [Parquet](https://avytheone.github.io/foldy/docs/parquet/) | Declare input columns and a native write target before choosing an executor | [parquet.ts](https://avytheone.github.io/foldy/docs/examples/io/parquet/) |

## [`@foldy/polars`](packages/polars/)

| Guide | Capabilities · [API](https://avytheone.github.io/foldy/docs/api/#Polars.layer) | Examples |
| --- | --- | --- |
| [Parquet scans](https://avytheone.github.io/foldy/docs/polars/) | Native filters, projections and grouped queries | [parquet-report.ts](https://avytheone.github.io/foldy/docs/examples/polars/parquet-report/) |
| [Native export](https://avytheone.github.io/foldy/docs/polars/#select-the-executor) | Write results inside Polars with create or replace mode | [write-parquet.ts](https://avytheone.github.io/foldy/docs/examples/polars/write-parquet/) |
| [Source parity](https://avytheone.github.io/foldy/docs/source-parity/) | Compare rows, CSV, JSONL and Parquet on one query | [source-parity.ts](https://avytheone.github.io/foldy/docs/examples/stats/source-parity/) |

## [`@foldy/stats`](packages/stats/)

| Guide | Capabilities · [API](https://avytheone.github.io/foldy/docs/stats-api/) | Examples |
| --- | --- | --- |
| [Descriptive statistics](https://avytheone.github.io/foldy/docs/stats/) | Quartiles, spread, skewness and kurtosis | [pilot.ts](https://avytheone.github.io/foldy/docs/examples/stats/pilot/) |
| [Reusable analyses](https://avytheone.github.io/foldy/docs/stats/#reuse-an-analysis-across-samples) | Pass field optics to summaries, correlations and bootstrap | [offer-prices.ts](https://avytheone.github.io/foldy/docs/examples/stats/offer-prices/) |
| [Distributions](https://avytheone.github.io/foldy/docs/distributions/) | 15 distributions, empirical CDFs, tail risk and sampling | [stock-risk.ts](https://avytheone.github.io/foldy/docs/examples/stats/stock-risk/) |
| [Fitting](https://avytheone.github.io/foldy/docs/distributions/#how-long-will-a-listener-stay) | Maximum likelihood, AIC and BIC | [listening-time.ts](https://avytheone.github.io/foldy/docs/examples/stats/listening-time/) |
| [Histograms](https://avytheone.github.io/foldy/docs/resampling/#count-deliveries-in-a-range) | Choose bin boundaries and keep both tails | [lead-times.ts](https://avytheone.github.io/foldy/docs/examples/stats/lead-times/) |
| [Mean differences](https://avytheone.github.io/foldy/docs/mean-tests/) | One-sample, paired and Welch’s t-tests with intervals | [paired-sales.ts](https://avytheone.github.io/foldy/docs/examples/stats/paired-sales/) |
| [Group comparisons](https://avytheone.github.io/foldy/docs/groups-and-ranks/) | ANOVA, Mann–Whitney, Wilcoxon, Kruskal–Wallis and p-value adjustment | [playlists.ts](https://avytheone.github.io/foldy/docs/examples/stats/playlists/) |
| [Proportions](https://avytheone.github.io/foldy/docs/proportions/) | Binomial test, Fisher’s exact test and χ² | [invitations.ts](https://avytheone.github.io/foldy/docs/examples/stats/invitations/) |
| [Associations](https://avytheone.github.io/foldy/docs/correlation/) | Pearson, Spearman, Kendall and covariance matrices | [audience.ts](https://avytheone.github.io/foldy/docs/examples/stats/audience/) |
| [Bootstrap](https://avytheone.github.io/foldy/docs/resampling/#keep-related-days-together) | Seeded cluster resampling and percentile intervals | [weekly-interval.ts](https://avytheone.github.io/foldy/docs/examples/stats/weekly-interval/) |

## Models

| Guide | Capabilities · [API](https://avytheone.github.io/foldy/docs/api/#Sales.fit) | Examples |
| --- | --- | --- |
| [Model classes](https://avytheone.github.io/foldy/docs/models/) | `Sales.fit()`, `Sales.predict()`, versioned `Sales.Fitted` and holdout RMSE | [sales.ts](https://avytheone.github.io/foldy/docs/examples/stats/sales/) · [holdout.ts](https://avytheone.github.io/foldy/docs/examples/stats/holdout/) |
| [Linear regression](https://avytheone.github.io/foldy/docs/regression/) | `Stats.Ols`, HC3, contrasts, Wald tests and prediction intervals | [forecast.ts](https://avytheone.github.io/foldy/docs/examples/stats/forecast/) · [traffic.ts](https://avytheone.github.io/foldy/docs/examples/stats/traffic/) |
| [Generalized models](https://avytheone.github.io/foldy/docs/generalized-models/) | `Stats.Glm` for logistic and Poisson regression with exposure for counts | [count-forecast.ts](https://avytheone.github.io/foldy/docs/examples/stats/count-forecast/) · [booth-hours.ts](https://avytheone.github.io/foldy/docs/examples/stats/booth-hours/) |
| [PCA](https://avytheone.github.io/foldy/docs/resampling/#compare-several-features) | `Stats.Pca`, loadings and projection onto fitted axes | [release-profile.ts](https://avytheone.github.io/foldy/docs/examples/stats/release-profile/) |
| [Diagnostics](https://avytheone.github.io/foldy/docs/diagnostics/) | Cook’s distance, ACF, PACF and Ljung–Box | [weekly-errors.ts](https://avytheone.github.io/foldy/docs/examples/stats/weekly-errors/) |

## [`@foldy/forecast`](packages/forecast/)

| Guide | Capabilities · [API](https://avytheone.github.io/foldy/docs/forecast-api/) | Examples |
| --- | --- | --- |
| [Order for a week](https://avytheone.github.io/foldy/docs/forecast/) | Mean, naive, drift, moving average and seasonal naive forecasts | [relay.ts](https://avytheone.github.io/foldy/docs/examples/forecast/relay/) |
| [Fields in a time series](https://avytheone.github.io/foldy/docs/forecast-api/#Forecast.series) | Share the same time and sales fields across a selection, a summary and a forecast | [week-11.ts](https://avytheone.github.io/foldy/docs/examples/forecast/week-11/) |
| [Smoothing](https://avytheone.github.io/foldy/docs/smoothing/) | Level, trend, damping and seasonality | [components.ts](https://avytheone.github.io/foldy/docs/examples/forecast/components/) |
| [Changes and errors](https://avytheone.github.io/foldy/docs/arima/) | Nonseasonal ARIMA and forecast error autocorrelation | [changes.ts](https://avytheone.github.io/foldy/docs/examples/forecast/changes/) |
| [Backtesting](https://avytheone.github.io/foldy/docs/backtesting/) | Point and total errors, MAE, RMSE, MASE and interval coverage | [backtest.ts](https://avytheone.github.io/foldy/docs/examples/forecast/backtest/) |
| [Purchase plan](https://avytheone.github.io/foldy/docs/backtesting/) | Interval for a sum, model persistence and Layer | [next-week.ts](https://avytheone.github.io/foldy/docs/examples/forecast/next-week/) |

## Effect

| Guide | Capabilities · [API](https://avytheone.github.io/foldy/docs/api/#Atom.runtime) | Examples |
| --- | --- | --- |
| [Layers](https://avytheone.github.io/foldy/docs/layers/) | Plug in sources and executors, handle typed errors | [layers.ts](https://avytheone.github.io/foldy/docs/examples/frame/layers/) |
| [Effect Atom](https://avytheone.github.io/foldy/docs/reactivity/) | Update predictions without refitting via `Sales.Current` | [what-if.ts](https://avytheone.github.io/foldy/docs/examples/stats/what-if/) |
| [Reactivity](https://avytheone.github.io/foldy/docs/reactivity/#refresh-after-a-successful-write) | Refresh queries by key after a mutation | [live-stock.ts](https://avytheone.github.io/foldy/docs/examples/frame/live-stock/) |
| [Composition](https://avytheone.github.io/foldy/docs/order/) | Join, derive and summarize in one workflow | [restock.ts](https://avytheone.github.io/foldy/docs/examples/frame/restock/) |

## Run locally

All Foldy libraries share one version. We use `0.0.*` for local builds. The first npm release will be `0.1.0`.

We’ll publish the libraries under [`@foldy` on npm](https://www.npmjs.com/org/foldy). The package named `foldy` belongs to a different project.

For now, run the examples from this repository. Install Git and [Bun](https://bun.sh/), then run these commands in a terminal. Bun links `@foldy/frame` and the other packages locally.

```sh
git clone https://github.com/avytheone/foldy.git
cd foldy
bun install --frozen-lockfile
bun packages/frame/examples/groups.ts
bun packages/stats/examples/stock-risk.ts
bun packages/stats/examples/sales.ts
bun packages/stats/examples/what-if.ts
bun packages/forecast/examples/backtest.ts
bun packages/frame/examples/live-stock.ts
```

## Coming soon

Planned packages include `@foldy/features` for feature engineering, `@foldy/ml` for machine learning, `@foldy/bayes` for Bayesian inference and `@foldy/causal` for causal inference.

## Learn at a record shop

[Meet Side B and choose a task](https://avytheone.github.io/foldy/docs/side-b/). Work through five decisions in order, or open any lesson with its own inputs and runnable example.

[Check the shelves](https://avytheone.github.io/foldy/docs/start/), [price a restock](https://avytheone.github.io/foldy/docs/order/), [evaluate an experiment](https://avytheone.github.io/foldy/docs/stats/) and [forecast next week’s sales](https://avytheone.github.io/foldy/docs/forecast/).

[Contributing](CONTRIBUTING.md) · [Building the docs](packages/www/) · [MIT License](LICENSE)
