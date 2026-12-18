# Which week moved the line?

**Model diagnostics** help you find where a prediction goes wrong. A **residual** is the observed result minus the fitted value. An **influential observation** is one that can change the fit substantially. Inspect its source before deciding what to do with it.

<!-- idea:influence -->

Launch night drew sixty visitors, yet just four copies sold. Fit all thirteen shifts once to see how strongly this single night affected the sales forecast.

## Find the influential observation

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats } from "@foldy/stats"

const visitors = [18, 32, 28, 40, 22, 42, 29, 25, 45, 21, 34, 27, 60]
const sales = [2, 10, 9, 9, 6, 13, 8, 7, 13, 7, 8, 9, 4]
const shifts = Frame.fromRows(visitors.map((visitors, i) => ({
  week: i + 1, visitors, sales: sales[i]!,
})))
const report = Effect.gen(function*() {
  const { diagnostics } = yield* Stats.olsInfluence(shifts, {
    key: $ => $.week, response: $ => $.sales,
    predictors: $ => ({ traffic: $.visitors }),
  })
  return yield* diagnostics.pipe(
    Frame.orderBy($ => [$.cooksDistance.desc()]),
    Frame.limit(1),
    Frame.collect,
  )
})
console.log(await Effect.runPromise(report.pipe(Effect.provide(Frame.local))))
```

The first result is **week 13**. The model predicts 10.15 sales, so the residual is 4 − 10.15 = **−6.15**. The row has leverage **0.54** and Cook’s distance **4.99**.

- `leverage` measures how unusual the predictors are for this design. It is the diagonal of the hat matrix.
- `studentized` scales the residual by its estimated standard deviation using the full fit.
- `pressResidual` is observed minus predicted when that row is left out. It is **−13.34** for the launch. The line fitted without the launch would extrapolate well beyond its usual traffic.
- `cooksDistance` measures how much the fitted values change when one observation is omitted. Investigate large values. A fixed cutoff is a poor reason to delete a row.

`Stats.olsInfluence` reads the training source once and returns the fit plus a **local** frame of diagnostics. Use a unique `key` to join back to the original records. Only complete observations enter the frame. If the training executor was Polars, provide `Frame.local` when reading these diagnostics. [Definition of OLS influence measures](https://www.statsmodels.org/stable/generated/statsmodels.stats.outliers_influence.OLSInfluence.html).

## Leave one week out

Refit twelve shifts at a time. The dashed line always uses all thirteen. Choose a week to leave out of the blue line. The ring marks its actual sales. Compare week 13 with week 12. Before moving the control, which omission do you expect to change the line more?

<!-- interactive -->

Leaving out week 12 barely moves the estimate at 27 visitors. Without week 13, the forecast at 60 visitors jumps from 10.15 to 17.34. The last part of the blue line then extends beyond the largest remaining crowd of 45. Treat it as extrapolation. Check the stock record before drawing a conclusion about demand.

## Check neighboring weeks

**Autocorrelation** compares a series with its own past. The **lag** is the number of steps between paired values. Repeated errors a week apart may mean that the forecast missed a weekly rhythm. Use equally spaced measurements.

<!-- idea:autocorrelation -->

We know the launch ran out of stock. For the ordinary-shift forecast, refit on the twelve comparable weeks. [weekly-errors.ts](../examples/weekly-errors.ts) passes those residuals directly to `Stats.autocorrelation`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats } from "@foldy/stats"

const visitors = [18, 32, 28, 40, 22, 42, 29, 25, 45, 21, 34, 27]
const sales = [2, 10, 9, 9, 6, 13, 8, 7, 13, 7, 8, 9]
const shifts = Frame.fromRows(visitors.map((visitors, i) => ({
  week: i + 1, visitors, sales: sales[i]!,
})))
const report = Effect.gen(function*() {
  const { diagnostics } = yield* Stats.olsInfluence(shifts, {
    key: $ => $.week, response: $ => $.sales,
    predictors: $ => ({ traffic: $.visitors }),
  })
  return yield* Stats.autocorrelation(diagnostics, {
    time: $ => $.key, value: $ => $.residual, lags: 3,
  })
})
console.log(await Effect.runPromise(report.pipe(Effect.provide(Frame.local))))
```

`time` is a numeric key. Rows are sorted by time, then checked for equal spacing. The default `step` is one. A gap, a duplicate or a missing measurement fails. Silently skipping a week would change what lag one means.

- `acf` compares values separated by a given lag, using the full sum of squared deviations as denominator. The ordinary-shift residuals have lag-one ACF about **−0.38**.
- `pacf` measures the remaining linear relationship after accounting for the intervening lags. Foldy uses Yule–Walker with unadjusted autocovariances.
- `ljungBox` accumulates squared autocorrelations through the reported lag. Its approximate chi-square p-value has `lag - modelDf` degrees of freedom. At zero or fewer it is `null`. Use `modelDf` for degrees of freedom consumed by a fitted time-series model. [Ljung–Box in statsmodels](https://www.statsmodels.org/stable/generated/statsmodels.stats.diagnostic.acorr_ljungbox.html).

With only twelve points, use the pattern to plan a longer check. A large p-value cannot establish independence.

## Check a distributional assumption

A **goodness-of-fit test** asks whether the observed pattern is plausible under a proposed distribution. For example, compare the observed and predicted fractions of requests below each waiting time. A small discrepancy alone cannot prove the model is right.

<!-- idea:fit-test -->

`Stats.jarqueBera` looks for skewness and excess kurtosis inconsistent with normality. It uses unadjusted central moments and a large-sample chi-square reference. The adjusted shape estimates in `Stats.describe` deliberately differ.

`Stats.kolmogorovSmirnov` compares the empirical CDF with a **continuous law specified independently**. For a small coding example, draw data from a known law and compare with that same fixed law.

```ts
import { Effect, Random } from "effect"
import { Frame } from "@foldy/frame"
import { Distribution, Stats } from "@foldy/stats"

const report = Effect.gen(function*() {
  const law = yield* Distribution.normal()
  const draws = yield* law.sample(500).pipe(Random.withSeed("calibration"))
  const frame = Frame.fromRows(draws.map(value => ({ value })))
  return yield* Stats.kolmogorovSmirnov(frame, { value: $ => $.value, distribution: law })
})
console.log(await Effect.runPromise(report.pipe(Effect.provide(Frame.local))))
```

`location` is the observed value at the largest gap. A positive `sign` means the empirical CDF is above the model there. The p-value is two-sided and asymptotic. Ties undermine its continuous reference. Fitting the parameters to these same observations also changes the null distribution. Do not use this p-value for a fitted normal curve on the sample or for discrete record counts. [One-sample KS assumptions](https://docs.scipy.org/doc/scipy/reference/generated/scipy.stats.ks_1samp.html).

[Why a record shop? Introduction to the Side B course](../../frame/docs/side-b.md)
