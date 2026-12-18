# Forecast API

Import `Forecast` from `@foldy/forecast` and `StatsError` from `@foldy/stats`. Start with [a week at Side B](/foldy/docs/forecast.md) or go to the [Foldy reference](/foldy/docs/api.md).

[Open the interactive example](/foldy/docs/forecast-api/#demo-api-search)

**Which model should I try?** You need a history of one quantity recorded at regular intervals. First [repeat the latest value or last week](/foldy/docs/forecast.md). For isolated spikes, try a [moving average](/foldy/docs/forecast/#start-with-a-benchmark). For growth and a weekly rhythm, try [smoothing with trend and seasonality](/foldy/docs/smoothing.md). If a spike tends to fade gradually, try [autoregression](/foldy/docs/arima.md). Compare errors [on the same dates](/foldy/docs/backtesting.md).

## Declare one regular series

Write `class Demand extends Forecast.HoltWinters(id, options) {}`. Every constructor takes a unique nonempty string ID and an options object with `version` (positive integer), `requires` (schema map of decoded inputs), `time`, `value`, optional `step` (positive number, default 1) and optional `maxRows`. Missing cells stop training and backtesting. Use a new version when the units or interpretation change.

| Constructor | Additional options | Forecast and minimum history |
| --- | --- | --- |
| `Forecast.series` | `{ requires, time, value, step?, maxRows? }` | Share numeric field optics and selectors between models. [Fields](/foldy/docs/examples/forecast/week-11.md) · [Selectors](/foldy/docs/examples/forecast/relay.md) |
| `Forecast.Mean` | None | Historical mean. At least one row. |
| `Forecast.Naive` | None | Last observation. At least one row. |
| `Forecast.Drift` | None | Last observation plus average change times horizon. At least two rows. |
| `Forecast.MovingAverage` | `window` | Fixed mean of the last `window` rows. Positive integer, at least that many rows. · [Choosing a window](/foldy/docs/forecast/#start-with-a-benchmark) |
| `Forecast.SeasonalNaive` | `period` | Repeat the last cycle. Integer period of at least two, at least one full cycle. |
| `Forecast.Ses` | `alpha?` | Simple exponential smoothing, initialized with the first value. At least two rows. · [Weight of a new reading](/foldy/docs/smoothing.md) |
| `Forecast.Holt` | `alpha?, beta?, damping?` | Smoothed level and slope, initialized at the second value with the first difference. At least three rows. |
| `Forecast.HoltWinters` | `period, alpha?, beta?, gamma?, damping?` | Additive seasonality, level and slope. At least `2 × period + 1` rows. [components.ts](/foldy/docs/examples/forecast/components.md) · [When cycles matter](/foldy/docs/smoothing/#add-a-repeating-cycle) |
| `Forecast.Arima` | `order: [p, d, q], constant?` | Nonseasonal conditional least squares. At least `d + 2p + q + Number(constant) + 1` rows. [changes.ts](/foldy/docs/examples/forecast/changes.md) · [What the three numbers mean](/foldy/docs/arima/#read-the-three-numbers) |

## Fields and selectors

All nine constructors accept the same series inputs as `Forecast.series`. Pass a numeric [field optic](/foldy/docs/optics.md) to either role. For example, `const daily = Forecast.series({ requires: Sale.fields, time: day, value: copies })` keeps both fields available for reuse. Pass `daily.value` to `Stats.describe` or select a training window with `daily.time.when(t => t.lte(70))`. [Week 11 example](/foldy/docs/examples/forecast/week-11.md).

Mix fields with expressions such as `time: day, value: $ => $.copies.mul(2)`. Existing callbacks and `copies.read` work as before. Each field must match a decoded column in `requires`. If your source schema also has unrelated columns, list only the required schemas there. Switching between `copies`, `copies.read` and `$ => $.copies` preserves the snapshot binding for that column.

Use `SeriesInput<typeof Sale.fields>` to annotate options that accept either form. With `satisfies SeriesInput<typeof Sale.fields>`, TypeScript retains the individual field types. `SeriesOptions<C>` keeps both selectors callable.

## Fit, save and predict

`Demand` is the name you choose. `model` is a fitted value, of type `typeof Demand.Fitted.Type`. The fitted value carries `n`, `step`, `lastTime`, `residualStdError` and method-specific `parameters`. Use `parameters.method` to distinguish them.

| Member | Input | Result |
| --- | --- | --- |
| `Forecast.fit` | `frame, Demand` or `Demand` in a pipeline | Same Effect as `Demand.fit(frame)`. |
| `Demand.fit` | `frame` | Effect yielding an independent model. Also `frame.pipe(Demand.fit)`. |
| `Demand.Current` | — | Active fit supplied via Layer or `Effect.provideService`. Training leaves the active fit unchanged. |
| `Demand.Fitted` | — | Effect Schema codec. Use `Schema.fromJsonString(Demand.Fitted)` for JSON. [next-week.ts](/foldy/docs/examples/forecast/next-week.md) |
| `Demand.predict` | `{ horizon, confidence? }` | Effect yielding a local `Frame<Prediction>` via `Demand.Current`. Use `model.predict(options)` for an explicit fit. Read the rows with `Frame.collect` and `Frame.local`. |
| `model.total` | Same options | Effect yielding a `ForecastTotal` with an interval for the sum across the horizon. |
| `Demand.total` | Same options | Sum using `Demand.Current`. |

`horizon` is a positive integer. `confidence` is strictly between 0 and 1, default 0.95. Each row has `time`, one-based `horizon`, `prediction`, `confidence`, `stdError`, `lower` and `upper`. Totals replace `time` with `startTime` and `endTime`. The first future key is `lastTime + step`. A fit can predict without its source or executor.

The `foldy/forecast/1` snapshot contains the fitted state, ID, version, spacing and a fingerprint of the selected expressions and method settings. Some methods retain recent values or innovations. Treat snapshots as data. The codec checks compatibility, dimensions and numeric constraints. It cannot verify provenance. A bad snapshot fails with `SchemaError`.

## Evaluate in time order

[Replay orders](/foldy/docs/backtesting.md) with the [complete comparison](/foldy/docs/examples/forecast/backtest.md). Supply `initial` (first cutoff in rows), `horizon` and optionally `stride` (advance in rows, default 1), `window` (last rows used at each origin, at most `initial`), `scalePeriod` (lag for MASE, default 1), `confidence` and `maxPredictions`. Counts are positive integers. Without a window the training set expands. Only complete horizons count.

| Member | Input | Result |
| --- | --- | --- |
| `Forecast.backtest` | `frame, Demand, options` or `Demand, options` in a pipeline | Effect yielding a `Backtest`. A single read, independent fit per origin. |
| `Demand.backtest` | `frame, options` | Same report. Requires no active model. |

`folds` is the number of origins. `predictions` contains one row per origin and lead. `totals` contains one per origin. Both are local frames with `origin`, `trainSize`, `actual` and `error` (actual minus prediction). `metrics`, `byHorizon` and `totalMetrics` report count, MAE, RMSE, signed mean error (`bias`), interval count and observed coverage. Coverage is `null` without intervals. Point metrics also include `mase`, the mean of `scaledAbsoluteError`. A missing or zero training denominator makes that score `null`.

## Estimation and limits

- [Smoothing](/foldy/docs/smoothing.md) uses weights from 0 to 1. `alpha` updates the level, `beta` is Holt’s trend weight (beta star), and `gamma` is the seasonal innovation weight with `alpha + gamma ≤ 1`. Damping is in (0, 1], default 1. Holt–Winters measures slope between the means of two cycles and averages the detrended deviations at each position. Unspecified weights minimize squared one-step errors after initialization using a deterministic local search.
- [ARIMA](/foldy/docs/arima.md) supports nonnegative integer orders with `p + q ≤ 12` and `d` from 0 to 2. A constant defaults on for `d = 0`, is optional for `d = 1` and excluded for `d = 2`. The recursion adds MA terms. Pure AR uses a stationary least-squares solution when available. Otherwise the search uses reflection coefficients. Local optima are possible. There is no automatic order selection.
- Intervals assume independent normal innovations of constant variance. The mean, recent mean and drift include uncertainty in their estimated mean or slope. Smoothing uses the root mean squared innovation after initialization. ARIMA uses residual degrees of freedom after conditioning and fitting. Both treat fitted parameters as fixed. For sums, Foldy accumulates each shock’s effects before squaring. With no residual degrees of freedom the scale and limits are `null`. No rounding or clipping is applied.
- The executor evaluates only selected expressions with Float64 arithmetic. Training and evaluation hold the selected rows in memory. Backtesting also stores `folds × horizon` points. Exceeding `maxRows` gives `OutputLimitExceeded`. Exceeding `maxPredictions` fails before fitting folds. Invalid parameters, observations, insufficient data, numerical limits and fit failures use `StatsError`. Source errors and requirements stay in the Effect type. See [execution](/foldy/docs/results.md).

[Why a record shop? Introduction to the Side B course](/foldy/docs/side-b.md)

## Full contracts

[`Forecast.series`](/foldy/docs/reference/forecast/Forecast.series.md) · [`Forecast.Mean`](/foldy/docs/reference/forecast/Forecast.Mean.md) · [`Forecast.Naive`](/foldy/docs/reference/forecast/Forecast.Naive.md) · [`Forecast.Drift`](/foldy/docs/reference/forecast/Forecast.Drift.md) · [`Forecast.MovingAverage`](/foldy/docs/reference/forecast/Forecast.MovingAverage.md) · [`Forecast.SeasonalNaive`](/foldy/docs/reference/forecast/Forecast.SeasonalNaive.md) · [`Forecast.Ses`](/foldy/docs/reference/forecast/Forecast.Ses.md) · [`Forecast.Holt`](/foldy/docs/reference/forecast/Forecast.Holt.md) · [`Forecast.HoltWinters`](/foldy/docs/reference/forecast/Forecast.HoltWinters.md) · [`Forecast.Arima`](/foldy/docs/reference/forecast/Forecast.Arima.md) · [`Forecast.fit`](/foldy/docs/reference/forecast/Forecast.fit.md) · [`Forecast.backtest`](/foldy/docs/reference/forecast/Forecast.backtest.md)
