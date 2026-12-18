# Statistics API

Import `Stats`, `Distribution` and `StatsError` from `@foldy/stats`. The [full API reference](/foldy/docs/api.md) covers frames, file access, model methods and Effect Atom.

[Open the interactive example](/foldy/docs/stats-api/#demo-api-search)

[Models](/foldy/docs/stats-api/#model-declarations) · [Distributions](/foldy/docs/stats-api/#distribution-constructors) · [Summaries](/foldy/docs/stats-api/#descriptions-and-fits) · [Matrices](/foldy/docs/stats-api/#associations-and-matrices) · [Tests](/foldy/docs/stats-api/#tests-and-intervals) · [Regression](/foldy/docs/stats-api/#regression-and-prediction) · [Diagnostics and PCA](/foldy/docs/stats-api/#diagnostics-and-principal-components)

Start with a question. What usually happens, and where are the delays? Compare the [mean and median](/foldy/docs/stats.md), then look at a [histogram](/foldy/docs/resampling.md). How reliable is the mean? For measurements collected in groups, try [bootstrapping whole groups](/foldy/docs/resampling/#keep-related-days-together).

To assess a change, decide what you want to compare. For two versions timed on the same inputs, use a [paired test](/foldy/docs/mean-tests.md). For successes out of all attempts, [compare proportions](/foldy/docs/proportions.md). To predict an outcome given known conditions, start with [regression](/foldy/docs/regression.md).

Use [`@foldy/forecast`](/foldy/docs/forecast-api.md) to predict future observations from a regular time series. The `@foldy/stats/adapter` entry point lets Foldy packages share sample validation, model declarations, codecs and numerical routines.

## Model declarations

[Declare a model](/foldy/docs/models.md) with `class Sales extends Stats.Ols(id, options) {}`. Use a unique nonempty ID and a positive integer `version`. The two schema maps describe decoded input types. `requires` covers prediction and training. `trainOnly` adds fields for the response or ordering key. Declare each field once.

| Method | Input | Result |
| --- | --- | --- |
| `Stats.Ols` | `id`, `{ version, requires, trainOnly, response, predictors, as?, covariance?, ... }` | Linear model with `fit`, `predict`, `Current` and `Fitted`. The fitted value is a `NamedOls`. · [What a line predicts](/foldy/docs/regression.md) |
| `Stats.Glm` | Same inputs with `family` and optional Poisson `exposure` instead of `covariance` | A declaration returning `NamedGlm`. Predictors and exposure can only use `requires`. · [Counts or probabilities](/foldy/docs/generalized-models.md) |
| `Stats.Pca` | `id`, `{ version, requires, trainOnly, columns, axes, rowOrder, ... }` | A declaration returning `NamedPca`. `model.project(frame)` adds all axes. `yield* Profile.project(frame)` uses `Profile.Current`. · [Why reduce dimensions?](/foldy/docs/resampling/#compare-several-features) |
| `Stats.fit` | `frame, Sales` or `Sales` in a pipeline | Same Effect as `Sales.fit(frame)`. Keeps source errors and requirements. |

The declarations accept the solver and sample options of the corresponding functions below. `model.predict(frame)` adds the column named by `as` (default `prediction`). `yield* Sales.predict(frame)` obtains the fitted value from `Sales.Current`. Both plans stay lazy. Use `Stats.predict` to change the output name or bindings and `Stats.project` to select individual axes.

Use `typeof Sales` for the declaration, `typeof Sales.Fitted.Type` for the trained value and `typeof Sales.Fitted.Encoded` for its snapshot. The exported class bases are `OlsModel`, `GlmModel` and `PcaModel`. A frame with rows `A` gains rows of type `Scored<A, "expectedSales">` when scoring with that column name. It must be free on every variant of `A`.

`Sales.Fitted` is a versioned Effect Schema codec. `Schema.fromJsonString(Sales.Fitted)` encodes a fit to JSON and restores it without reading the source. Incompatible snapshots fail with `SchemaError`. For one-off analysis use `Stats.ols`, `Stats.glm` and `Stats.pca` directly.

[Class and fitted model methods](/foldy/docs/api/#model-classes) · [Train and save](/foldy/docs/examples/stats/sales.md) · [Evaluate a fit](/foldy/docs/examples/stats/holdout.md) · [Reactive forecast](/foldy/docs/examples/stats/what-if.md)

## Field optics as arguments

An [optic](/foldy/docs/optics.md) from `Offer.optic("price")` or `Frame.field(Offer, "price")` can stand in for its reader. `Stats.describe(price)`, `Stats.describe({ value: price })` and `Stats.describe({ value: $ => $.price })` all read the same column. The direct form `Stats.describe(frame, price)` also works. Use the options object to set `missing`, `maxRows` or method-specific parameters.

- **One measurement.** `describe`, `empirical`, `tTest` and `jarqueBera` accept a bare numeric field with default settings. A test that needs a reference distribution or probability still requires that option.
- **Several inputs.** Save `const pair = Stats.correlation({ x: price, y: copies })` and pass it to any compatible frame. Apply a selection first with `catalog.pipe(Frame.select(available), pair)`. Each field reads only its own column. Any role can also take a callback, such as `group: $ => $.copies.gt(2)`.
- **Named features.** Use `predictors: { ask: price, visitors }` or `columns: { price, double: $ => $.copies.mul(2) }`. The keys name the features. The callback form `predictors: $ => ({ ask: $.price })` remains available. When rebinding `predict` or `project`, keep the fitted feature names. PCA accepts names and fields in `rowOrder`.
- **Scope.** `Stats.histogram(price.read($), options)` takes an expression inside `Frame.summarize`. `Stats.estimate` takes concrete feature values. Use `price.lens` with `Frame.vary` to build scenarios in memory.

Use `Column<Row, number>` for a numeric field or selector and `Columns<Row, "ask" | "visitors">` for named numeric inputs. For explicit options, `WithFields<OlsOptions<Row, "ask">>` accepts both forms. The original `Selector`, `NumericColumns` and callbacks in option types stay callable. [Runnable example](/foldy/docs/examples/stats/offer-prices.md)

## Execution and errors

A frame analysis accepts `Stats.describe(frame, options)` or `frame.pipe(Stats.describe(options))`. The type `Analysis<B, E, R>` keeps source errors `E` and services `R`. Its full signature is `Effect.Effect<B, E | Frame.Failure | StatsError, R | Frame.Executor>`. Supply [the executor](/foldy/docs/layers.md) at the boundary. Only applications that use a current model need to supply that model. Use `Stats.Engine<"describe" | "fit">` to pass a subset of methods to an analysis function.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats } from "@foldy/stats"

const data = Frame.fromRows([{ sales: 3 }])
const report = data.pipe(
  Stats.tTest({ value: $ => $.sales }),
  Effect.catchTag("StatsError", error =>
    error.reason === "InsufficientData" ? Effect.succeed(null) : Effect.fail(error)),
)
console.log(await Effect.runPromise(report.pipe(Effect.provide(Frame.local))))
```

`SampleOptions` includes `maxRows` and `missing`. Each analysis projects the necessary columns and collects observations in memory. `maxRows` limits projected rows **before** dropping missing values. If omitted there is no cap. Exceeding it raises `OutputLimitExceeded`. The default `missing: "drop"` removes whole rows with a null or undefined selected value. `"fail"` rejects such observations. Read `n` and `dropped` on the result. PCA and time series require complete data.

A `Selector<A, V>` maps `Frame.Fields<A>` to a row expression that may be missing. Numeric observations must be finite. A `Category` is a string, boolean, bigint or finite number. Frame errors and source failures remain separate from `StatsError`.

| Error or reason | Inspect |
| --- | --- |
| `StatsError` | Inspect `reason` and optional `cause` and `row`. Treat `column` as a role only if `typeof error.column === "string"`. On Bun an omitted role may expose an Error location. |
| `InvalidArgument` | Options, probability, interval level or method |
| `SelectorFailed` | Original exception in `cause` |
| `InvalidObservation` | Selected cell, support, duplicate key or time gap. When present, `row` starts at 1 and `column` names a role or feature. |
| `InsufficientData` | Complete cases and residual degrees of freedom |
| `ConstantSample` | Variation required by the method |
| `SingularDesign` | Dependent predictors or restrictions, or unit leverage with HC3 |
| `NoConvergence` | Separation, iteration budget or numerical convergence |
| `NumericRange` | Value outside the available numerical range |

## Distribution constructors

Start with the possible outcomes. A count takes distinct values such as 0, 1 and 2. Use a **discrete** distribution for it. The time between requests can take any value within a range. A **continuous** model can describe it. Compare the shape with [your observations](/foldy/docs/distributions.md) or see the [NIST gallery of distributions](https://www.itl.nist.gov/div898/handbook/eda/section3/eda366.htm).

`yield* Distribution.normal()` returns an immutable continuous distribution. `yield* Distribution.poisson({ rate: 6 })` returns a discrete one. Each constructor is an Effect with `StatsError` and no executor requirement. Pass one object with the named parameters.

| Continuous | Parameters and convention | When to use it |
| --- | --- | --- |
| `Distribution.normal` | `mean = 0`, `stdDev = 1` | Roughly symmetric measurement noise around a typical value. |
| `Distribution.logNormal` | `meanLog = 0`, `stdDevLog = 1` on the natural log scale | A positive duration with occasional long delays. Its logarithm looks bell-shaped. |
| `Distribution.uniform` | `min = 0`, `max = 1`, strictly increasing | Draw a random delay with equal chances for intervals of the same length. |
| `Distribution.exponential` | `rate`, mean `1 / rate` | How long until the next independent arrival at a steady rate? |
| `Distribution.gamma` | `shape` and `rate`, mean `shape / rate` | How long until several such arrivals? Use the number of arrivals as the shape. |
| `Distribution.beta` | `alpha`, `beta` on [0, 1] | Model a continuously varying fraction such as CPU utilization over a minute. |
| `Distribution.weibull` | `shape`, `scale` | Model time to failure when the risk changes with age. |
| `Distribution.studentT` | `df`, centered at zero with unit scale | Check a mean when the spread has to be estimated from the sample. |
| `Distribution.chiSquare` | `df` | Check how far actual counts depart from expected counts. |
| `Distribution.f` | `df1` numerator, `df2` denominator | Compare variation between groups with variation within groups in ANOVA. |

| Discrete | Parameters and support | When to use it |
| --- | --- | --- |
| `Distribution.bernoulli` | `probability`, 0 or 1 | Will a single request succeed? |
| `Distribution.binomial` | Integer `trials` in [0, 10⁸], `probability`, counts successes | How many of ten independent retries with the same success probability will work? |
| `Distribution.poisson` | `rate` in [0, 10⁸], counts starting at 0 | How many independent arrivals will we see in an hour at a steady rate? |
| `Distribution.geometric` | `probability > 0`, trials through first success starting at 1 | How many attempts until the first success? |
| `Distribution.negativeBinomial` | Integer `successes` in [1, 10⁸], `probability > 0`, failures before that many successes | How many failures before the third success? |

Probabilities are in [0, 1]. Scales, standard deviations and continuous rates must be positive. Shape parameters (including alpha and beta) and degrees of freedom are in [10⁻⁸, 10⁸]. Undefined theoretical moments give `null`. A defined moment outside finite Float64 fails construction.

## Distribution queries

Here `law` is the result of a constructor such as `yield* Distribution.normal()`. All laws expose `name`, `kind`, `mean` and `variance`. [Try the stock example](/foldy/docs/distributions.md) for a discrete tail.

| Method | Input | Result |
| --- | --- | --- |
| `law.cdf` | `x` | Probability of X ≤ x. |
| `law.survival` | `x` | Probability of X > x. Prefer this for small right tails. |
| `law.pdf` | `x` | Continuous density. |
| `law.logPdf` | `x` | Natural log of the density. |
| `law.pmf` | `k` | Discrete mass. Nonintegers have zero mass. |
| `law.logPmf` | `k` | Natural log of the mass. |
| `law.quantile` | `p` | Effect yielding the lower quantile. For counts, the smallest supported value with CDF ≥ p. |
| `law.inverseSurvival` | `q` | Effect yielding the inverse upper tail without subtracting from one. |
| `law.draw` | — | `yield* law.draw` gets one value from the Effect random service. |
| `law.sample` | `n` | Effect yielding an array of `n` draws. Use `Random.withSeed` to repeat draws. |

Log zero is `-Infinity`. Continuous densities can diverge at the support boundary. Inverse endpoints may be infinite. Random draws use inverse transforms and finite precision. Very small probabilities can underflow.

## Descriptions and fits

Reading `Stats.describe`? Check how many measurements were used (`n`) and dropped (`dropped`). Compare the mean with the median. Look at `stdDev` for the spread of **individual measurements**. Use the standard error (`standardError`) for the precision of the **estimated mean** from independent observations.

| Method | Selectors and options | Result |
| --- | --- | --- |
| `Stats.describe` | Field or `value`, `ddof = 1` | `mean`, `variance`, `stdDev`, `standardError`, `min`, `q1`, `median`, `q3`, `max`, `iqr`, `mad`, `skewness`, `excessKurtosis` |
| `Stats.empirical` | Field or `value` | Step `cdf`, `survival` and effectful `quantile` returning an observed value |
| `Stats.fitDistribution` | `value`, `family` | `parameters`, `distribution`, `logLikelihood`, `aic`, `bic` |
| `Stats.histogram` | Group expression with `breaks`, `closed: "left"`, `tails: "keep"` | Counts including both tails. Use inside `Frame.summarize` with `Frame.local`. · [Spot occasional slowdowns](/foldy/docs/resampling.md) |
| `Stats.bootstrapMean` | `value`, `clusterBy`, `resamples = 5000`, `random.seed = 1`, `interval.confidence = 0.95` | Per-row `mean`, percentile `lower` and `upper`, plus `clusters` and sample size for frames · [How to resample groups](/foldy/docs/resampling/#keep-related-days-together) |

`describe` uses linear interpolation at `(n - 1) × p`, raw median absolute deviation and bias-corrected shape statistics. Dispersion is null for `n ≤ ddof`. Skewness needs three rows and excess kurtosis four, both with positive spread. `ddof` must be a nonnegative safe integer.

`fitDistribution` uses closed-form maximum likelihood for `normal`, `logNormal` (positive), `exponential` (nonnegative), `poisson` (nonnegative safe integers) and `bernoulli` (booleans or 0/1). Log-normal and exponential locations are fixed at zero. Normal scales use divisor `n`. For `gamma` and `weibull` supply positive values. For `beta` supply continuous fractions strictly between zero and one. These three fits use [numerical maximum likelihood](/foldy/docs/distributions.md) and require variation.

`bootstrapMean` samples whole clusters with replacement. `sampling.count` defaults to the number of clusters. Cluster order follows first appearance. The deterministic xorshift32 generator uses a nonzero unsigned 32-bit seed independent of `Random.withSeed`. The [array form](/foldy/docs/source-parity.md) accepts fields or row functions and returns an executor-free Effect. Arrays require finite values and string or finite numeric cluster keys. Apply the frame form to handle missing values.

## Associations and matrices

`method` selects `"pearson"` (default), `"spearman"` or `"kendall"`. Spearman uses average ranks. Kendall uses tau-b. For inference and limits, see [correlation](/foldy/docs/correlation.md).

| Method | Input | Result |
| --- | --- | --- |
| `Stats.correlation` | `x`, `y`, `method` | `coefficient`, `alternative`, `pValue`, `inference`, `confidenceInterval` (only Pearson at n > 3). Requires n ≥ 3. · [How to choose a measure](/foldy/docs/correlation.md) |
| `Stats.correlationMatrix` | `columns`, `method` | Named `columns` and `values[a][b]`, null for a constant column. Requires n ≥ 2. |
| `Stats.covarianceMatrix` | `columns`, `ddof = 1` | `columns` and `values[a][b]` on one common sample. Requires n > ddof. |

For grouped measures use [Frame.variance, Frame.stdDev, Frame.covariance and Frame.correlation](/foldy/docs/aggregation.md) on the query itself.

## Tests and intervals

For directional tests `alternative` is `"two-sided"` (default), `"greater"` or `"less"`. Where intervals are available, `confidence` defaults to 0.95 and lies strictly between 0 and 1. `confidenceInterval` contains `level`, `lower` and `upper`. A null endpoint is unbounded. Tests below return `statistic`, `pValue`, `n` and `dropped` unless indicated.

[Mean tests](/foldy/docs/mean-tests.md) share `nullValue = 0` and report `method`, `estimate`, `standardError`, `df`, `cohensD` and a confidence interval. A group must be boolean for two independent samples. True comes first.

| Method | Input | Result |
| --- | --- | --- |
| `Stats.tTest` | Field or `value` | One-sample t, n ≥ 2 |
| `Stats.pairedTTest` | `x`, `y` | t on the differences x − y, n ≥ 2 pairs · [How to measure the gain](/foldy/docs/mean-tests.md) |
| `Stats.independentTTest` | `value`, `group`, `variance` | `"welch"` by default, or `"pooled"`. At least two per group. Adds `nTrue`, `nFalse`, `meanTrue`, `meanFalse`. |
| `Stats.binomialTest` | `success`, `probability` | Exact boolean test. `successes`, `proportion` and Clopper–Pearson interval. |
| `Stats.fisherExact` | `group`, `success` | Boolean 2 × 2 `observed` in true/false order for both axes. Sample `oddsRatio` may be infinite. |
| `Stats.chiSquareTest` | `row`, `column` | Categories, `maxCells = 1000000`, `correction = false`. `df`, `observed`, `expected`, `minExpected`, `cramersV`, `corrected`. |
| `Stats.mannWhitney` | `value`, `group` | U for the true group, `superiority` and group sizes. Exact through 40 total. Continuity correction on by default for large samples. |
| `Stats.wilcoxon` | `x`, `y` | Signed ranks. Reports `zeros`, rank sums `positive` and `negative`. Exact through 50 nonzero differences. Continuity correction off by default. |
| `Stats.anova` | `value`, `group` | One-way F. `groups` with labels, sizes and means, `dfBetween`, `dfWithin`, `sumSquaresBetween`, `sumSquaresWithin`, `etaSquared`. · [When differences stand out](/foldy/docs/groups-and-ranks.md) |
| `Stats.kruskalWallis` | `value`, `group` | Tie-corrected H, chi-square reference, `df`. Like ANOVA, accepts category labels. |
| `Stats.adjustPValues` | Array of probabilities, `{ method }` | Adjusted values for a family of tests. Returns an Effect without a frame. |

The two-sided binomial and Fisher tests order outcomes by probability under the null. See [proportions](/foldy/docs/proportions.md). For Mann–Whitney and Wilcoxon, `method: "auto"` uses exact conditional midrank enumeration within the limits above. `"exact"` fails above those limits. `"asymptotic"` uses a tie-adjusted normal approximation with optional `continuity`. Two-sided exact rank p-values double the smaller inclusive tail and cap at one. Wilcoxon removes zero differences before ranking.

`Stats.adjustPValues(values, { method })` returns an Effect of adjusted probabilities in the original order. Choose `"holm"`, `"bonferroni"`, `"benjamini-hochberg"` or `"benjamini-yekutieli"`. The [playlist study](/foldy/docs/groups-and-ranks.md) defines one comparison family.

## Regression and prediction

Use `response: $ => $.sales` and `predictors: $ => ({ traffic: $.visitors })`. An intercept is included unless `intercept: false`. Fits require a full rank design, at least one predictor and n greater than the number of fitted coefficients. The fit stores predictor expressions and numerical parameters. It can outlive a snapshot.

| Method | Input | Result |
| --- | --- | --- |
| `Stats.ols` | `covariance` | `"classical"` by default or `"HC3"`. `rSquared`, `adjustedRSquared`, `residualStdError`, `residualSumSquares`, classical `fStatistic` and `fPValue` when defined. |
| `Stats.olsInfluence` | OLS + unique `key` | `fit` and a local `diagnostics` frame with `key`, `fitted`, `residual`, `leverage`, `studentized`, `pressResidual` and `cooksDistance`. Undefined deletion measures are null. |
| `Stats.glm` | `family`, `exposure?` | `"binomial"` logit for 0/1 or boolean, `"poisson"` log link for nonnegative safe integers. `hasExposure`, `iterations`, `deviance`, `nullDeviance`, `pearsonChiSquare`. |
| `Stats.contrast` | `fit`, `{ weights, intercept?, nullValue? }` | Linear combination in coefficient units. Unspecified weights, intercept weight and null value default to zero. Accepts `confidence` and `alternative`. |
| `Stats.wald` | `fit`, array of constraints | Joint `statistic`, `reference` (F or chi-square), `df`, `dfResidual` and `pValue`. Each constraint uses the same weights and null as a contrast. |
| `Stats.estimate` | `fit`, `{ predictors, exposure?, confidence?, interval? }` | Response `estimate` and `confidenceInterval`, `linearPredictor` and `linkStandardError`. Default `"mean"`. `"prediction"` requires classical OLS. |
| `Stats.predict` | `fit`, `frame`, `{ as, predictors?, exposure? }` | Lazy frame with a fresh fitted response column. Also `frame.pipe(Stats.predict(fit, options))`. Rebinding requires all feature names. |

Fits expose `family`, `coefficients`, `intercept` (null when omitted), `dfResidual`, `logLikelihood`, `aic` and `bic`. The last three are null for zero OLS residual variance. Each coefficient contains `estimate`, `standardError`, `statistic`, `pValue` and `confidenceInterval`. A zero standard error leaves the statistic and p-value null.

For [unequal observation times](/foldy/docs/generalized-models.md), only Poisson models accept `exposure`. Fit with a positive numeric column. A single estimate or new predictor mapping defaults to one unit. Score with `exposure` in the same units to predict totals. Reusing the original mapping also reuses its exposure.

[OLS](/foldy/docs/regression.md) uses t inference. [GLMs](/foldy/docs/generalized-models.md) use asymptotic normal inference on the link scale and iteratively reweighted least squares with `maxIterations = 100` and `tolerance = 1e-10`. Tolerance must be strictly between 0 and 1. Fit, contrast and estimate use a default confidence level of 0.95. Contrast and estimate inherit the fitted level if it was changed.

## Diagnostics and principal components

| Method | Input | Result |
| --- | --- | --- |
| `Stats.jarqueBera` | Field or `value` | Unadjusted `skewness` and `excessKurtosis`. Requires four rows and positive spread. Asymptotic chi-square with two degrees of freedom. |
| `Stats.kolmogorovSmirnov` | `value`, `distribution` | One-sample, two-sided asymptotic test against a specified continuous law. Adds `location`, `sign` and `ties`. |
| `Stats.autocorrelation` | `value`, `time`, `lags` | Consecutive numeric times with `step = 1` and `modelDf = 0` by default. Lags 1 through `lags < n` give `acf`, `pacf`, `ljungBox`, `df` and nullable `pValue`. · [Choosing a lag](/foldy/docs/diagnostics.md) |
| `Stats.pca` | `columns`, `rowOrder`, `axes`, `maxRows?` | Standardized PCA, default `scale.ddof = 1`, `orient.tolerance = 1e-8`, first significant loading positive. `spectrum` and named axes with `eigenvalue` and `loadings`. |
| `Stats.project` | `fit`, `frame`, `{ axes, columns? }` | Lazy PCA scores with fresh axis names. Supply all training feature names if rebinding. |

See [residual checks](/foldy/docs/diagnostics.md) and [PCA conventions](/foldy/docs/resampling.md). The numerical tests use checked-in examples generated with [SciPy](https://docs.scipy.org/doc/scipy/reference/stats.html) and [statsmodels](https://www.statsmodels.org/stable/regression.html). Neither is a runtime dependency.

[Why a record shop? Introduction to the Side B course](/foldy/docs/side-b.md)

## Full contracts

[`Stats.Ols`](/foldy/docs/reference/stats/Stats.Ols-model.md) · [`Stats.Glm`](/foldy/docs/reference/stats/Stats.Glm-model.md) · [`Stats.Pca`](/foldy/docs/reference/stats/Stats.Pca-model.md) · [`Stats.fit`](/foldy/docs/reference/stats/Stats.fit.md) · [`StatsError`](/foldy/docs/reference/stats/StatsError.md) · [`Distribution.normal`](/foldy/docs/reference/stats/Distribution.normal.md) · [`Distribution.logNormal`](/foldy/docs/reference/stats/Distribution.logNormal.md) · [`Distribution.uniform`](/foldy/docs/reference/stats/Distribution.uniform.md) · [`Distribution.exponential`](/foldy/docs/reference/stats/Distribution.exponential.md) · [`Distribution.gamma`](/foldy/docs/reference/stats/Distribution.gamma.md) · [`Distribution.beta`](/foldy/docs/reference/stats/Distribution.beta.md) · [`Distribution.weibull`](/foldy/docs/reference/stats/Distribution.weibull.md) · [`Distribution.studentT`](/foldy/docs/reference/stats/Distribution.studentT.md) · [`Distribution.chiSquare`](/foldy/docs/reference/stats/Distribution.chiSquare.md) · [`Distribution.f`](/foldy/docs/reference/stats/Distribution.f.md) · [`Distribution.bernoulli`](/foldy/docs/reference/stats/Distribution.bernoulli.md) · [`Distribution.binomial`](/foldy/docs/reference/stats/Distribution.binomial.md) · [`Distribution.poisson`](/foldy/docs/reference/stats/Distribution.poisson.md) · [`Distribution.geometric`](/foldy/docs/reference/stats/Distribution.geometric.md) · [`Distribution.negativeBinomial`](/foldy/docs/reference/stats/Distribution.negativeBinomial.md) · [`law.cdf`](/foldy/docs/reference/stats/law.cdf.md) · [`law.survival`](/foldy/docs/reference/stats/law.survival.md) · [`law.pdf`](/foldy/docs/reference/stats/law.pdf.md) · [`law.logPdf`](/foldy/docs/reference/stats/law.logPdf.md) · [`law.pmf`](/foldy/docs/reference/stats/law.pmf.md) · [`law.logPmf`](/foldy/docs/reference/stats/law.logPmf.md) · [`law.quantile`](/foldy/docs/reference/stats/law.quantile.md) · [`law.inverseSurvival`](/foldy/docs/reference/stats/law.inverseSurvival.md) · [`law.draw`](/foldy/docs/reference/stats/law.draw.md) · [`law.sample`](/foldy/docs/reference/stats/law.sample.md) · [`Stats.describe`](/foldy/docs/reference/stats/Stats.describe.md) · [`Stats.empirical`](/foldy/docs/reference/stats/Stats.empirical.md) · [`Stats.fitDistribution`](/foldy/docs/reference/stats/Stats.fitDistribution.md) · [`Stats.histogram`](/foldy/docs/reference/stats/Stats.histogram.md) · [`Stats.bootstrapMean`](/foldy/docs/reference/stats/Stats.bootstrapMean.md) · [`Stats.correlation`](/foldy/docs/reference/stats/Stats.correlation.md) · [`Stats.correlationMatrix`](/foldy/docs/reference/stats/Stats.correlationMatrix.md) · [`Stats.covarianceMatrix`](/foldy/docs/reference/stats/Stats.covarianceMatrix.md) · [`Stats.tTest`](/foldy/docs/reference/stats/Stats.tTest.md) · [`Stats.pairedTTest`](/foldy/docs/reference/stats/Stats.pairedTTest.md) · [`Stats.independentTTest`](/foldy/docs/reference/stats/Stats.independentTTest.md) · [`Stats.binomialTest`](/foldy/docs/reference/stats/Stats.binomialTest.md) · [`Stats.fisherExact`](/foldy/docs/reference/stats/Stats.fisherExact.md) · [`Stats.chiSquareTest`](/foldy/docs/reference/stats/Stats.chiSquareTest.md) · [`Stats.mannWhitney`](/foldy/docs/reference/stats/Stats.mannWhitney.md) · [`Stats.wilcoxon`](/foldy/docs/reference/stats/Stats.wilcoxon.md) · [`Stats.anova`](/foldy/docs/reference/stats/Stats.anova.md) · [`Stats.kruskalWallis`](/foldy/docs/reference/stats/Stats.kruskalWallis.md) · [`Stats.adjustPValues`](/foldy/docs/reference/stats/Stats.adjustPValues.md) · [`Stats.ols`](/foldy/docs/reference/stats/Stats.ols.md) · [`Stats.olsInfluence`](/foldy/docs/reference/stats/Stats.olsInfluence.md) · [`Stats.glm`](/foldy/docs/reference/stats/Stats.glm.md) · [`Stats.contrast`](/foldy/docs/reference/stats/Stats.contrast.md) · [`Stats.wald`](/foldy/docs/reference/stats/Stats.wald.md) · [`Stats.estimate`](/foldy/docs/reference/stats/Stats.estimate.md) · [`Stats.predict`](/foldy/docs/reference/stats/Stats.predict.md) · [`Stats.jarqueBera`](/foldy/docs/reference/stats/Stats.jarqueBera.md) · [`Stats.kolmogorovSmirnov`](/foldy/docs/reference/stats/Stats.kolmogorovSmirnov.md) · [`Stats.autocorrelation`](/foldy/docs/reference/stats/Stats.autocorrelation.md) · [`Stats.pca`](/foldy/docs/reference/stats/Stats.pca.md) · [`Stats.project`](/foldy/docs/reference/stats/Stats.project.md)
