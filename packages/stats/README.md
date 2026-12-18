# `@foldy/stats`

[Guide](https://avytheone.github.io/foldy/docs/stats/) · [Models](https://avytheone.github.io/foldy/docs/models/) · [Fit and restore](https://avytheone.github.io/foldy/docs/fit-and-save/) · [API](https://avytheone.github.io/foldy/docs/reference/#stats) · [Examples](https://avytheone.github.io/foldy/docs/examples/) · [На русском](README.ru.md)

Analyze a typed Foldy frame with Effect. Select columns using the same expressions as the rest of your query. Fit a distribution, compare groups or train a regression and apply it to a new frame.

| Guide | API | Example |
| --- | --- | --- |
| [Analyze with field optics](https://avytheone.github.io/foldy/docs/optics/) | [`Stats.describe(price)`](https://avytheone.github.io/foldy/docs/stats-api/#Stats.describe) | [offer-prices.ts](https://avytheone.github.io/foldy/docs/examples/stats/offer-prices/) |
| [Declare and save a model](https://avytheone.github.io/foldy/docs/models/) | [`Stats.Ols`](https://avytheone.github.io/foldy/docs/stats-api/#Stats.Ols) | [sales.ts](https://avytheone.github.io/foldy/docs/examples/stats/sales/) |
| [Describe a sample](https://avytheone.github.io/foldy/docs/stats/) | [`Stats.describe`](https://avytheone.github.io/foldy/docs/stats-api/#Stats.describe) | [pilot.ts](https://avytheone.github.io/foldy/docs/examples/stats/pilot/) |
| [Estimate tail risk](https://avytheone.github.io/foldy/docs/distributions/) | [`Distribution.poisson`](https://avytheone.github.io/foldy/docs/stats-api/#Distribution.poisson) | [stock-risk.ts](https://avytheone.github.io/foldy/docs/examples/stats/stock-risk/) |
| [Fit a distribution](https://avytheone.github.io/foldy/docs/distributions/) | [`Stats.fitDistribution`](https://avytheone.github.io/foldy/docs/stats-api/#Stats.fitDistribution) | [listening-time.ts](https://avytheone.github.io/foldy/docs/examples/stats/listening-time/) |
| [Compare paired observations](https://avytheone.github.io/foldy/docs/mean-tests/) | [`Stats.pairedTTest`](https://avytheone.github.io/foldy/docs/stats-api/#Stats.pairedTTest) | [paired-sales.ts](https://avytheone.github.io/foldy/docs/examples/stats/paired-sales/) |
| [Compare groups and adjust p-values](https://avytheone.github.io/foldy/docs/groups-and-ranks/) | [`Stats.anova`](https://avytheone.github.io/foldy/docs/stats-api/#Stats.anova) | [playlists.ts](https://avytheone.github.io/foldy/docs/examples/stats/playlists/) |
| [Test proportions](https://avytheone.github.io/foldy/docs/proportions/) | [`Stats.fisherExact`](https://avytheone.github.io/foldy/docs/stats-api/#Stats.fisherExact) | [invitations.ts](https://avytheone.github.io/foldy/docs/examples/stats/invitations/) |
| [Compare correlations](https://avytheone.github.io/foldy/docs/correlation/) | [`Stats.correlationMatrix`](https://avytheone.github.io/foldy/docs/stats-api/#Stats.correlationMatrix) | [audience.ts](https://avytheone.github.io/foldy/docs/examples/stats/audience/) |
| [Resample clusters](https://avytheone.github.io/foldy/docs/resampling/) | [`Stats.bootstrapMean`](https://avytheone.github.io/foldy/docs/stats-api/#Stats.bootstrapMean) | [weekly-interval.ts](https://avytheone.github.io/foldy/docs/examples/stats/weekly-interval/) |
| [Compute prediction intervals](https://avytheone.github.io/foldy/docs/regression/) | [`Stats.estimate`](https://avytheone.github.io/foldy/docs/stats-api/#Stats.estimate) | [forecast.ts](https://avytheone.github.io/foldy/docs/examples/stats/forecast/) |
| [Model event rates](https://avytheone.github.io/foldy/docs/generalized-models/) | [`Stats.Glm`](https://avytheone.github.io/foldy/docs/stats-api/#Stats.Glm) | [booth-hours.ts](https://avytheone.github.io/foldy/docs/examples/stats/booth-hours/) |
| [Project principal components](https://avytheone.github.io/foldy/docs/resampling/) | [`Stats.Pca`](https://avytheone.github.io/foldy/docs/stats-api/#Stats.Pca) | [release-profile.ts](https://avytheone.github.io/foldy/docs/examples/stats/release-profile/) |
| [Check residuals](https://avytheone.github.io/foldy/docs/diagnostics/) | [`Stats.autocorrelation`](https://avytheone.github.io/foldy/docs/stats-api/#Stats.autocorrelation) | [weekly-errors.ts](https://avytheone.github.io/foldy/docs/examples/stats/weekly-errors/) |

## One model for an application

Declare a class, train it when building the layer and score new rows. The next shift has no `sold` column yet.

```ts
import { Effect, Layer, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Stats } from "@foldy/stats"

class Sales extends Stats.Ols("example/Sales", {
  version: 1, as: "expected",
  requires: { visitors: Schema.Number },
  trainOnly: { sold: Schema.Number },
  predictors: $ => ({ traffic: $.visitors }),
  response: $ => $.sold,
}) {}

const history = Frame.fromRows([
  { visitors: 20, sold: 5 }, { visitors: 30, sold: 9 }, { visitors: 40, sold: 10 },
])
const next = Frame.fromRows([{ visitors: 30 }])

const active = Layer.effect(Sales.Current, Sales.fit(history))
const forecast = Sales.predict(next).pipe(Effect.flatMap(Frame.collect))
console.table(await Effect.runPromise(forecast.pipe(
  Effect.provide(active), Effect.provide(Frame.local),
)))
```

At 30 visitors the forecast is **8 sales**. For a local fit, use `const model = yield* Sales.fit(history)` and `model.predict(next)`. [Save the model through Sales.Fitted](https://avytheone.github.io/foldy/docs/models/) or [connect the forecast to Effect Atom](https://avytheone.github.io/foldy/docs/reactivity/).

## Is a listening booth worth the shelf space?

A shop compares two shifts each week. The booth replaces a shelf that normally sells two records. How many more records does the booth shift sell?

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats } from "@foldy/stats"

const shifts = Frame.fromRows([
  { booth: 2, plain: 3 }, { booth: 10, plain: 7 }, { booth: 9, plain: 5 },
  { booth: 9, plain: 9 }, { booth: 6, plain: 4 }, { booth: 13, plain: 8 },
  { booth: 8, plain: 7 }, { booth: 7, plain: 6 }, { booth: 13, plain: 9 },
  { booth: 7, plain: 4 }, { booth: 8, plain: 10 }, { booth: 9, plain: 5 },
  { booth: 4, plain: null },
])
const report = shifts.pipe(Stats.pairedTTest({
  x: $ => $.booth,
  y: $ => $.plain,
  maxRows: 13,
}))
const result = await Effect.runPromise(report.pipe(Effect.provide(Frame.local)))
console.log(result.n, result.dropped, result.estimate, result.confidenceInterval)
```

The last shift has no match. The other **12 pairs** average **two extra sales**, with a 95% confidence interval from **0.59 to 3.41**. [Move the target](https://avytheone.github.io/foldy/docs/mean-tests/) to see why a gain over zero still leaves the decision open.

Statistical fits collect the selected data in memory. Filter first and set `maxRows`. For grouped variances, covariances and correlations use `Frame.variance`, `Frame.covariance` and `Frame.correlation` inside `Frame.summarize`. Supply `Frame.local` or the [Parquet executor](https://avytheone.github.io/foldy/docs/polars/) at the boundary.

## Run from source

All Foldy libraries share one version. We use `0.0.*` for local builds. The first npm release will be `0.1.0`.

[Set up the workspace](https://avytheone.github.io/foldy/docs/start/) and run these commands from its root.

```sh
bun packages/stats/examples/sales.ts
bun packages/stats/examples/paired-sales.ts
```

[Foldy on GitHub](https://github.com/avytheone/foldy) · [MIT](https://github.com/avytheone/foldy/blob/main/LICENSE)
