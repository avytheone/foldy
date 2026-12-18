# Forecasting sales

Use **linear regression** when you can name inputs that may help predict a number. Give it past inputs and outcomes in the same rows. It learns how the expected result changes with each input while the others stay fixed. Be careful beyond the range you observed.

**Linear regression**. Suppose a fitted rule for a backup allows 10 seconds for setup and 3 more per GB. What happens when the file doubles?

- 2 GB → 16 seconds. The model adds 6 seconds of work to the fixed setup time.
- 4 GB → 22 seconds. The setup time stays fixed. Two extra gigabytes add 6 seconds if other conditions stay the same.

The shop expects 30 visitors next Friday. How many records will they buy? Estimating long-run average sales and planning for one particular Friday need different intervals.

## Choose a forecast

A **confidence interval for the mean** describes uncertainty about the average of many similar cases. A **prediction interval** is for a single new case. It is usually wider because even under identical conditions individual results vary.

**Confidence and prediction intervals**. A build normally takes 10 minutes. Suppose the model reports two 95% intervals. Which should you use?

- Average cost → 9–11 minutes. For a large batch of similar builds, start with the interval for the expected time per build.
- Next build → 4–16 minutes. The prediction interval also allows for variation between runs. The next one might be slow even when the average is well known.

Each point represents an ordinary shift. The line estimates mean sales for a given visitor count. Compare the two shaded bands.

[Open the interactive example](/foldy/docs/regression/#demo-regression)

At 30 visitors, both estimates are **8.34**. The 95% interval for the mean is about **7.35 to 9.33**. A new shift has its own random variation, so the 95% prediction interval is wider, about **4.78 to 11.90**. Both calculations assume 30 visitors are known. Forecast error in that number would add uncertainty.

## Fit once and ask two questions

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Stats } from "@foldy/stats"

const shifts = Frame.fromRows([
  { visitors: 18, sales: 2 }, { visitors: 32, sales: 10 }, { visitors: 28, sales: 9 },
  { visitors: 40, sales: 9 }, { visitors: 22, sales: 6 }, { visitors: 42, sales: 13 },
  { visitors: 29, sales: 8 }, { visitors: 25, sales: 7 }, { visitors: 45, sales: 13 },
  { visitors: 21, sales: 7 }, { visitors: 34, sales: 8 }, { visitors: 27, sales: 9 },
])

class Sales extends Stats.Ols("side-b/Friday", {
  version: 1, as: "expectedSales",
  requires: { visitors: Schema.Number }, trainOnly: { sales: Schema.Number },
  response: $ => $.sales,
  predictors: $ => ({ visitors: $.visitors }),
}) {}

const report = Effect.gen(function*() {
  const fit = yield* Sales.fit(shifts)
  const predictors = { visitors: 30 }
  const mean = yield* Stats.estimate(fit, { predictors })
  const next = yield* Stats.estimate(fit, { predictors, interval: "prediction" })
  return { slope: fit.coefficients.visitors, mean, next }
})
console.log(await Effect.runPromise(report.pipe(Effect.provide(Frame.local))))
```

`Sales.fit` fits [the declared model](/foldy/docs/models.md) by ordinary least squares. The slope is about **0.30 records per visitor**. Ten more visitors are associated with roughly three more sales. That relationship is estimated from shifts with 18 to 45 visitors and sufficient stock. Think twice before extending the line beyond that range.

The intercept is the fitted value at zero visitors. It can be unrealistic outside the data. Use `intercept: false` only if the model should pass through the origin. A straight line can predict a negative count. [Poisson regression](/foldy/docs/generalized-models.md) keeps the mean positive.

## Score the next schedule

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Stats } from "@foldy/stats"

const shifts = Frame.fromRows([
  { visitors: 18, sales: 2 }, { visitors: 32, sales: 10 }, { visitors: 28, sales: 9 },
  { visitors: 40, sales: 9 }, { visitors: 22, sales: 6 }, { visitors: 42, sales: 13 },
  { visitors: 29, sales: 8 }, { visitors: 25, sales: 7 }, { visitors: 45, sales: 13 },
  { visitors: 21, sales: 7 }, { visitors: 34, sales: 8 }, { visitors: 27, sales: 9 },
])
const schedule = Frame.fromRows([{ slot: "early", visitors: 25 }, { slot: "late", visitors: 40 }])
class Sales extends Stats.Ols("side-b/Friday", {
  version: 1, as: "expectedSales",
  requires: { visitors: Schema.Number }, trainOnly: { sales: Schema.Number },
  response: $ => $.sales,
  predictors: $ => ({ visitors: $.visitors }),
}) {}

const report = Effect.gen(function*() {
  const fit = yield* Sales.fit(shifts)
  return yield* Frame.collect(fit.predict(schedule))
})
console.log(await Effect.runPromise(report.pipe(Effect.provide(Frame.local))))
```

`Stats.estimate` takes numbers in the units of the fitted features. `fit.predict(schedule)` adds `expectedSales` to the lazy frame using just `visitors`. If that column is called `expected` instead, use `Stats.predict(fit, schedule, { as: "expectedSales", predictors: $ => ({ visitors: $.expected }) })`. Rebind every predictor and choose a fresh output name. Handle missing or nonfinite predictor values before scoring.

The [complete example](/foldy/docs/examples/stats/forecast.md) trains on regular shifts and predicts on a new schedule. A model can outlive a snapshot. A plan that still reads that snapshot must finish inside its scope.

## Test several coefficients

A **coefficient** tells you how a prediction changes for one extra unit of an input. A **contrast** combines coefficients to answer a particular question. A joint test checks several conditions at once. Set the units and choose your question first.

**Coefficients, contrasts and joint tests**. A latency model adds 4 ms per extra hop and saves 6 ms with a cache.

- One more hop → +4 ms. One coefficient describes the change with the cache setting held fixed.
- Two hops and a cache → +2 ms. This contrast combines both changes. Two extra hops cost 8 ms and the cache saves 6.
- Can we drop both? → Joint test. Test whether both coefficients can be zero together. The two estimates alone cannot tell us how precise they are.

In [traffic.ts](/foldy/docs/examples/stats/traffic.md) both visitor count and plays are known after closing. The predictors move together. Each individual interval covers zero, yet the joint test gives **F(2, 9) = 8.28** and **p = 0.0091**. The data say more about the pair than about each predictor in isolation.

- `Stats.contrast(fit, { weights: { visitors: 10, plays: 3 } })` estimates a change of ten visitors and three plays together. The estimate is 2.66 sales with a wide interval. Omitted weights are zero.
- `Stats.wald(fit, [{ weights: { visitors: 1 } }, { weights: { plays: 1 } }])` asks whether both slopes are zero. Restrictions must be linearly independent. OLS uses an F reference. A generalized linear model uses chi-square.
- A variable measured after the shift would leak future information into a forecast made before opening. Use the traffic-only model for ordering.

## What the intervals assume

Classical inference assumes a correctly specified linear mean, independent errors with common variance and normal errors for exact small-sample intervals. `covariance: "HC3"` changes coefficient uncertainty using [leverage-adjusted residuals](https://www.statsmodels.org/stable/generated/statsmodels.regression.linear_model.OLSResults.HC3_se.html). It keeps the same estimates and uses a t reference for individual tests. HC3 inference is approximate. It cannot correct serial dependence or recover demand after a stockout.

The solver scales predictors and uses pivoted Householder QR. It rejects a rank-deficient design. Inspect [influential rows and residuals](/foldy/docs/diagnostics.md) before relying on a narrow interval.

When all observations fall on the fitted line to working precision, the reported residual scale is zero. Foldy treats a residual norm no greater than `8 × Number.EPSILON × p` times the response norm as roundoff. Here `p` counts fitted coefficients and the response is centered if there is an intercept. The overall F test, coefficient p-values, log likelihood, AIC and BIC are then `null`. A perfect fit on the training rows says little about a future shift.

[Why a record shop? Introduction to the Side B course](/foldy/docs/side-b.md)

## API in this code

[`Frame.fromRows`](/foldy/docs/reference/frame/Frame.fromRows.md) · [`Stats.Ols`](/foldy/docs/reference/stats/Stats.Ols-model.md) · [`Stats.estimate`](/foldy/docs/reference/stats/Stats.estimate.md) · [`Frame.local`](/foldy/docs/reference/frame/Frame.local.md) · [`Frame.collect`](/foldy/docs/reference/frame/Frame.collect.md)
