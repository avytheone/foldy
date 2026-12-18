# Statistical models

How long should a print job take? At submission time you know the page count. Once the job finishes, you know its duration. A model declaration can separate the columns available **now** from those available **only in history**.

## Start with the prediction row

Choose the output you want to add to `{ job: "A", pages: 25 }`. Here it is `expected`, an estimate of average printing time in minutes. Ordinary least squares fits a line to the historic page counts and durations by minimizing the sum of squared residuals.

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Stats } from "@foldy/stats"

class Minutes extends Stats.Ols("printing/Minutes", {
  version: 1,
  requires: { pages: Schema.Number },
  trainOnly: { minutes: Schema.Number },
  response: $ => $.minutes,
  predictors: $ => ({ pages: $.pages }),
  as: "expected",
}) {}

const history = Frame.fromRows([
  { pages: 10, minutes: 4 }, { pages: 20, minutes: 5 },
  { pages: 30, minutes: 9 }, { pages: 40, minutes: 10 },
])
const queue = Frame.fromRows([{ job: "A", pages: 25 }])

const read = Effect.gen(function*() {
  const fitted = yield* Minutes.fit(history)
  const scored = fitted.predict(queue)
  return yield* Frame.collect(scored)
})
const rows = await Effect.runPromise(read.pipe(Effect.provide(Frame.local)))
console.log(JSON.stringify(rows))
```

```json
[{"job":"A","pages":25,"expected":7}]
```

Here the average page count is 25 and the average time is 7 minutes. With an intercept, the fitted line passes through that point. This gives us a simple independent check. Four jobs cannot tell us whether the estimate will hold for a different printer.

## Three different values

1. **Declaration.** `Minutes` fixes the input contract and formula. `requires` lists fields used when predicting. `trainOnly` adds fields for learning. Moving `minutes` to `requires` would force callers to know the answer before asking the question.
2. **Fit.** `Minutes.fit(history)` is an Effect. Running it reads the selected fields, fits the coefficients in memory and returns an independent value of type `typeof Minutes.Fitted.Type`. Limit the training population and use `maxRows` to reject an unexpectedly large input.
3. **Plan.** `fitted.predict(queue)` returns a frame with `job: string`, `pages: number` and `expected: number`. It retains the queue’s errors and requirements. Only reading this frame needs the queue. Pick a fresh output name.

Training a model does not make it the current one. Use the fitted value to compare candidates. To select one version for a service, provide `Layer.succeed(Minutes.Current, fitted)` and obtain the plan with `yield* Minutes.predict(queue)`. [Save and restore a fitted model](/foldy/docs/fit-and-save.md) shows the whole round trip.

Choose a distinct model id for each target. The key for `Current` uses the model kind, id and version. It cannot tell that one formula estimates minutes and another estimates seconds. If the keys coincide, supplying the first fit can make a call on the second class return a number in the wrong unit. Change the version when the meaning changes.

## When the input changes

**How many minutes will a job take?** With predictors and a response, `Stats.Ols` estimates the average time. `fitted.predict(rows)` adds that estimate to each row. For probabilities or counts see `Stats.Glm`.

**Which features move together?** `Stats.Pca` needs several measurements and an ordering key. It requires no response. `fitted.project(rows)` adds component scores.

**How many jobs next week?** Fit `Forecast.SeasonalNaive` to regularly spaced observations. `yield* fitted.predict({ horizon: 7 })` produces a local frame. `yield* fitted.total({ horizon: 7 })` estimates the sum.

A forecast horizon counts steps. To interpret seven steps as a week you need daily observations. [Evaluate forecasts on past cutoffs](/foldy/docs/evaluate-forecast.md) before choosing a rule.

## What the type cannot promise

Validate external rows with a schema at the source. The declarations in `requires` describe decoded values. A duration in seconds is still a number. Version the declaration when units change and record the training interval alongside the saved fit.

Keep later jobs out of training. Predict them before looking at their durations. Compare [errors on held-out data](/foldy/docs/examples/stats/holdout.md) with a simple baseline such as the training mean. Use [influence diagnostics](/foldy/docs/diagnostics.md) to understand the training sample. A confidence interval for the mean and a prediction interval for one new job answer [different questions](/foldy/docs/regression.md).

## API in this code

[`Stats.Ols`](/foldy/docs/reference/stats/Stats.Ols-model.md) · [`Frame.fromRows`](/foldy/docs/reference/frame/Frame.fromRows.md) · [`Frame.collect`](/foldy/docs/reference/frame/Frame.collect.md) · [`Frame.local`](/foldy/docs/reference/frame/Frame.local.md)
