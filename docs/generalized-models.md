# Counts and probabilities

When the outcome is a count, **Poisson regression** estimates how many events to expect under given conditions. Keep counts, including zeros, alongside those conditions. For a yes-or-no outcome on a single attempt, use a probability model instead.

**Poisson regression for counts**. Four equal shifts logged 0, 0, 1 and 3 incidents. What if the log records shifts only when something breaks?

- All shifts → 1 per shift. Four incidents in four shifts. Quiet shifts tell the model how often nothing happens.
- Only with incidents → 2 per shift. Losing the two quiet shifts doubles the observed mean. A model trained on this log would start with a biased sample.

Two questions need different predictions. How many records will the shop sell? What is the probability that a visitor buys one? A generalized linear model connects both to the same frame API.

## A count for the next order

Use `family: "poisson"` for nonnegative integer counts. The model fits the natural log of the conditional mean. Each shift here has the same duration. We assume no stock limit on these twelve shifts.

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Distribution, Stats } from "@foldy/stats"

const shifts = Frame.fromRows([
  { visitors: 18, sales: 2 }, { visitors: 32, sales: 10 }, { visitors: 28, sales: 9 },
  { visitors: 40, sales: 9 }, { visitors: 22, sales: 6 }, { visitors: 42, sales: 13 },
  { visitors: 29, sales: 8 }, { visitors: 25, sales: 7 }, { visitors: 45, sales: 13 },
  { visitors: 21, sales: 7 }, { visitors: 34, sales: 8 }, { visitors: 27, sales: 9 },
])

class Orders extends Stats.Glm("side-b/ShiftOrders", {
  version: 1, family: "poisson",
  requires: { visitors: Schema.Number }, trainOnly: { sales: Schema.Number },
  response: $ => $.sales,
  predictors: $ => ({ traffic: $.visitors }),
}) {}

const report = Effect.gen(function*() {
  const fit = yield* Orders.fit(shifts)
  const mean = yield* Stats.estimate(fit, { predictors: { traffic: 30 } })
  const orders = yield* Distribution.poisson({ rate: mean.estimate })
  return { mean, risk: orders.survival(8), stock: yield* orders.quantile(0.9) }
})
console.log(await Effect.runPromise(report.pipe(Effect.provide(Frame.local))))
```

At 30 visitors, the fitted mean is about **8.01** sales. The estimated 95% interval for that mean is **6.53 to 9.82**. The store needs **12 copies** to cover 90% of shifts if the fitted rate is correct. That calculation plugs in one rate. It does not account for uncertainty in the rate itself.

[Compare all three plans](/foldy/docs/examples/stats/count-forecast.md).

| Assumption | Expected orders | Risk with eight copies | 90% stock |
| --- | ---: | ---: | ---: |
| Initial guess | 6.00 | 15.3% | 9 |
| One rate across regular shifts | 8.42 | 46.5% | 12 |
| Rate for 30 visitors | 8.01 | 40.8% | 12 |

Poisson assumes the conditional variance equals the conditional mean. Inspect `pearsonChiSquare / dfResidual` and the residuals. Much larger variation or many zero shifts can make a Poisson forecast misleading.

## Compare shifts of different lengths

**Exposure** is how much opportunity there was for events to happen. Record a positive duration or population size alongside each count. This lets you compare rates across different lengths of observation and predict a count for a new duration.

**Exposure and rates**. A worker had 6 errors in 3 hours. Another had 8 in 8 hours. Which should you inspect first?

- Total → 6 < 8. The second produced more errors over a longer run.
- Per hour → 2 > 1. The first failed twice as often per hour. Duration is the exposure here.

A month later, Side B sometimes assigns a host to help listeners. The booth sold **18 records in six hours** with a host and **20 in ten hours** without one. Before deciding which shift to schedule, compare the two over the same number of hours.

[Open the interactive example](/foldy/docs/generalized-models/#demo-generalized-models)

Use `exposure` for the time each count covers. A Poisson model adds `log(hours)` to the linear predictor with a fixed coefficient of one. If the hourly rate stays the same, twice the hours give twice the expected sales. Pass a positive duration in its original units. Foldy takes the logarithm.

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Stats } from "@foldy/stats"

const shifts = Frame.fromRows([
  { host: false, hours: 2, sales: 4 }, { host: false, hours: 3, sales: 5 },
  { host: false, hours: 2, sales: 6 }, { host: false, hours: 3, sales: 5 },
  { host: true, hours: 1, sales: 2 }, { host: true, hours: 2, sales: 6 },
  { host: true, hours: 1, sales: 4 }, { host: true, hours: 2, sales: 6 },
])

class HourlySales extends Stats.Glm("side-b/HourlySales", {
  version: 1, family: "poisson", as: "expected",
  requires: { host: Schema.Boolean, hours: Schema.Number }, trainOnly: { sales: Schema.Number },
  response: $ => $.sales,
  predictors: $ => ({ staffed: Frame.ifElse($.host, 1, 0) }),
  exposure: $ => $.hours,
}) {}

const report = Effect.gen(function*() {
  const fit = yield* HourlySales.fit(shifts)
  const hour = yield* Stats.estimate(fit, { predictors: { staffed: 1 } })
  const shift = yield* Stats.estimate(fit, { predictors: { staffed: 1 }, exposure: 3 })
  return [hour.estimate, shift.estimate, Math.exp(fit.coefficients.staffed.estimate)]
})
console.log(await Effect.runPromise(report.pipe(Effect.provide(Frame.local))))
```

With a host the fitted rate is **3 per hour**, or **9 in three hours**. Without a host it is **2 per hour**. The rate ratio is **1.5**, with an approximate 95% confidence interval from **0.79 to 2.84**. Equal rates remain plausible. Staff coverage also depends on the schedule, so this comparison alone cannot establish cause and effect.

[Score both schedules](/foldy/docs/examples/stats/booth-hours.md). `fit.predict(schedule)` reuses the fitted exposure expression. When you [supply new predictors](https://www.statsmodels.org/stable/generated/statsmodels.genmod.generalized_linear_model.GLM.predict.html), exposure defaults to one. Supply `exposure: $ => $.hours` alongside `predictors` for the expected count over each new shift. Use the same time units as in training.

## A probability for one visitor

**Logistic regression** estimates the chance of an event on one attempt. Each training row needs the conditions and a yes-or-no outcome. The result is a probability between zero and one. Choosing when to act on it is a separate decision.

**Logistic regression and decision thresholds**. A model estimates a 12% chance of failure on the next job. Should we start a spare worker?

- Threshold 5% → Start one. A cheap spare and an expensive failure can justify a low threshold.
- Threshold 20% → Wait. For a job that is cheap to retry, you might tolerate more risk. The estimated probability stayed the same.

Use `family: "binomial"` with a boolean or 0/1 response per trial. The logit link models log odds. Code a yes/no predictor explicitly with `Frame.ifElse`.

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Stats } from "@foldy/stats"

const visits = Frame.fromRows(Array.from({ length: 13 }, (_, i) => ({
  invited: i < 8,
  bought: i < 6 || i === 8,
})))
class Purchase extends Stats.Glm("side-b/Purchase", {
  version: 1, family: "binomial", as: "probability",
  requires: { invited: Schema.Boolean }, trainOnly: { bought: Schema.Boolean },
  response: $ => $.bought,
  predictors: $ => ({ invitation: Frame.ifElse($.invited, 1, 0) }),
}) {}

const report = Effect.gen(function*() {
  const fit = yield* Purchase.fit(visits)
  const invited = yield* Stats.estimate(fit, { predictors: { invitation: 1 } })
  const others = yield* Stats.estimate(fit, { predictors: { invitation: 0 } })
  const oddsRatio = Math.exp(fit.coefficients.invitation.estimate)
  return { invited: invited.estimate, others: others.estimate, oddsRatio }
})
console.log(await Effect.runPromise(report.pipe(Effect.provide(Frame.local))))
```

With just an intercept and an invitation indicator, fitted probabilities reproduce the sample proportions, **0.75** and **0.20**. Exponentiating the slope gives the odds ratio, **12**. For this small trial report the [exact comparison](/foldy/docs/proportions.md) alongside those estimates.

## Read the model output

- `fit.coefficients`, `Stats.contrast` and `Stats.wald` operate on the **link scale**. Exponentiating a Poisson slope gives a multiplier of the expected count per unit change in the predictor, holding other predictors fixed.
- `Stats.estimate` transforms fitted values and interval endpoints back to the **response scale**. `fit.predict` adds fitted means or probabilities to rows. Individual prediction intervals are available only for classical OLS.
- Coefficient intervals and p-values use asymptotic normal theory. Likelihood, AIC and BIC are useful for comparing models of the same observations and response with comparable likelihoods. Check `n` and the actual included rows first.

## When fitting stops

The solver uses [iteratively reweighted least squares](https://www.statsmodels.org/stable/generated/statsmodels.genmod.generalized_linear_model.GLM.fit.html) with a QR solve and step halving. If every invited visitor buys and nobody else does, a logistic slope can grow without bound. Look for separation or a redundant predictor before changing `maxIterations` or `tolerance`. `StatsError` distinguishes `NoConvergence`, `SingularDesign` and a constant outcome with no finite intercept.

With the default intercept, an all-zero Poisson sample or a binomial response with only one outcome gives `ConstantSample`. With `intercept: false` a finite solution can exist for the same response, depending on the predictor values. Omit the intercept only when the model warrants that constraint.

[Why a record shop? Introduction to the Side B course](/foldy/docs/side-b.md)

## API in this code

[`Frame.fromRows`](/foldy/docs/reference/frame/Frame.fromRows.md) · [`Stats.Glm`](/foldy/docs/reference/stats/Stats.Glm-model.md) · [`Stats.estimate`](/foldy/docs/reference/stats/Stats.estimate.md) · [`Distribution.poisson`](/foldy/docs/reference/stats/Distribution.poisson.md) · [`law.survival`](/foldy/docs/reference/stats/law.survival.md) · [`law.quantile`](/foldy/docs/reference/stats/law.quantile.md) · [`Frame.local`](/foldy/docs/reference/frame/Frame.local.md) · [`Frame.ifElse`](/foldy/docs/reference/frame/Frame.ifElse.md)
