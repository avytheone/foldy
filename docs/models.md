# Declare a model once

A **model** captures a pattern in observations. Regression learns to estimate a response from known conditions. Principal component analysis finds directions of variation across features without a target response.

**Training and prediction**. Downloads of 1, 2 and 3 MB took 3, 5 and 7 seconds on a link. How long might 4 MB take?

- Fit → 1 s + 2 s per MB. A straight line fits these transfers. It has a fixed cost and a cost for each extra megabyte.
- Predict → 9 seconds. The size is known before downloading. Check the estimate on a new file, especially if network conditions change.

In regression, the known conditions are called **features** or predictors. The quantity to predict is the **response**. You know it for training rows. Use `fit` to learn the rule and `predict` to apply it to new rows.

For tomorrow’s shift you know the price and the expected visitors. You will only know how many copies sold after closing. Put that distinction in the type of the model.

## Train on history and predict on a schedule

Declare a class with `Stats.Ols` and give it a stable ID. Call its static methods directly, without `new`. The first prediction below uses the value returned by `Sales.fit`. The second loads the same model from JSON and selects it through an Effect layer.

```ts
import { Frame } from "@foldy/frame"
import { Effect, Layer, Schema } from "effect"
import { Stats } from "@foldy/stats"

const sales = Frame.fromRows([
  { visitors: 20, price: 18, copies: 6 }, { visitors: 20, price: 22, copies: 4 },
  { visitors: 30, price: 18, copies: 9 }, { visitors: 30, price: 22, copies: 5 },
  { visitors: 40, price: 18, copies: 11 }, { visitors: 40, price: 22, copies: 8 },
])
const upcoming = Frame.fromRows([
  { slot: "early", visitors: 25, price: 20 },
  { slot: "late", visitors: 35, price: 20 },
])

class Sales extends Stats.Ols("side-b/Sales", {
  version: 1,
  as: "expectedSales",
  requires: { visitors: Schema.Number, price: Schema.Number },
  trainOnly: { copies: Schema.Number },
  response: $ => $.copies,
  predictors: $ => ({ traffic: $.visitors, price: $.price }),
  covariance: "HC3",
}) {}

const report = Effect.gen(function*() {
  const model = yield* Sales.fit(sales)
  const direct = model.predict(upcoming)

  const Json = Schema.fromJsonString(Sales.Fitted)
  const text = yield* Schema.encodeEffect(Json)(model)
  const active = Layer.effect(Sales.Current, Schema.decodeUnknownEffect(Json)(text))
  const restored = yield* Sales.predict(upcoming).pipe(Effect.provide(active))

  return { direct: yield* Frame.collect(direct), restored: yield* Frame.collect(restored) }
})
console.log(await Effect.runPromise(report.pipe(Effect.provide(Frame.local))))
```

Both paths keep the shift name, visitors and price. They add one column.

| slot | visitors | price | expectedSales |
| --- | ---: | ---: | ---: |
| early | 25 | 20 | 6.0417 |
| late | 35 | 20 | 8.2917 |

Run [sales.ts](/foldy/docs/examples/stats/sales.md) to separate training and serving into two programs. In [holdout.ts](/foldy/docs/examples/stats/holdout.md) the actual counts for those shifts are 6 and 9. Checking both prices and then measuring the error on the same snapshot gives an RMSE of **0.502 copies**. Two rows illustrate how to measure error. Use a larger independent sample to judge predictive quality.

## Set the input boundary

A **holdout** is a set of examples kept out of training. Hide their answers, predict them, then compare with reality. When predicting the future, reserve a later period and keep those answers out of model selection too.

**Holdout data**. A lookup table remembers every build time by commit. How well can it predict tomorrow's jobs?

- Replay training jobs → Zero error. The exact answers are in the table. This tells us how well it remembers.
- Try new commits → No matches. The first unseen commit exposes the problem. A useful model needs inputs that carry over, such as project size.

- `requires` lists the decoded fields available at prediction time. The `predictors` selector sees only these fields. Its keys give the coefficient names, here `traffic` and `price`.
- `trainOnly` adds fields that only `response` can read. The response can be an expression. A shift without `copies` can be scored but cannot train this model. Use disjoint keys and put decoding at the [source](/foldy/docs/results.md).
- `as` defaults to `prediction`. Choose a fresh name. The input may contain extra columns. TypeScript preserves them along with the source errors and services.
- Keep selectors pure. Foldy captures the expressions once for the declaration. Check when each field becomes available in the real world. A value computed from tomorrow’s data can still leak into a column with a valid type.

The rows selected for training are collected in memory. Filter first and set `maxRows` to cap the input before missing observations are dropped. Use `missing: "fail"` for strict regression input. PCA always requires complete features.

## Pick the version explicitly or through a layer

| Expression | Result |
| --- | --- |
| `yield* Sales.fit(sales)` | An independent fitted value. Also `yield* sales.pipe(Sales.fit)`, `yield* Stats.fit(sales, Sales)` or `yield* sales.pipe(Stats.fit(Sales))`. |
| `model.predict(upcoming)` | A lazy frame. Also `upcoming.pipe(model.predict)`. |
| `yield* Sales.Current` | The model supplied by this application. Use `typeof Sales.Fitted.Type` for its TypeScript type. |
| `yield* Sales.predict(upcoming)` | The same lazy transformation using that service. |
| `Sales.Fitted` | An Effect Schema codec for saving a model and restoring it with this declaration. |
| `yield* Frame.collect(plan)` | Execute with the new source and its executor. Training services are no longer needed. |

A fit never replaces the active version. To train at startup use `Layer.effect(Sales.Current, Sales.fit(sales))`. For tests use `Layer.succeed(Sales.Current, model)`. Keep the layer alive across [reactive predictions](/foldy/docs/reactivity.md).

To compare two fits, pipe `Stats.predict(baseline, { as: "baseline" })` and `Stats.predict(candidate, { as: "candidate" })` into the same query. Supply `predictors` when the new table has different field names. For a single calculation, the functions `Stats.ols`, `Stats.glm` and `Stats.pca` infer fields directly from a frame. Reusing their original expressions requires the original row shape.

## Save the fit and keep the declaration in code

Use `Sales.Fitted` as an Effect Schema codec. Plain `JSON.stringify(model)` loses internal parameters. The codec keeps normalized parameters and fit statistics. It reconstructs the coefficient table and reattaches local expressions. No training rows, functions or services are serialized. The receiving program needs the matching declaration.

Keep a unique ID per model and a positive integer `version`. Change it when units, inputs or interpretation change. Each training run can have its own storage key under that version. The format version in `foldy/ols/1`, `foldy/glm/1` or `foldy/pca/1` belongs to the codec. Decoding checks identity, expression fingerprints, feature order, dimensions and numeric constraints. Incompatible snapshots fail with `SchemaError`. These checks cannot establish provenance or detect a change of units upstream.

Check the declaration during startup. An invalid ID or version can throw when you declare the class. Expression validation can run the first time you access `Sales.Fitted`. These exceptions can precede the Effect error channel. The [file example](/foldy/docs/fit-and-save.md) separates training, writing and reading.

## Choose a model family

- [Linear regression](/foldy/docs/regression.md) uses `Stats.Ols`. Use `Stats.estimate` for intervals and `Stats.contrast` or `Stats.wald` for restrictions on fitted coefficients.
- [Counts and probabilities](/foldy/docs/generalized-models.md) use `Stats.Glm`. Declare a Poisson exposure in `requires` so prediction can use the new duration.
- [Principal components](/foldy/docs/resampling.md) use `Stats.Pca`. Put the order key in `trainOnly`. Call `model.project(frame)` or `yield* Profile.project(frame)` for the declared axes.

[Why a record shop? Introduction to the Side B course](/foldy/docs/side-b.md)

## API in this code

[`Frame.fromRows`](/foldy/docs/reference/frame/Frame.fromRows.md) · [`Stats.Ols`](/foldy/docs/reference/stats/Stats.Ols-model.md) · [`Frame.collect`](/foldy/docs/reference/frame/Frame.collect.md) · [`Frame.local`](/foldy/docs/reference/frame/Frame.local.md)
