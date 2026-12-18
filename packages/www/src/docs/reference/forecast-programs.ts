import { example } from "./program.ts"

const series = (types = "") => `import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Forecast` + (types ? ", type " + types.split(" ").join(", type ") : "") + ` } from "@foldy/forecast"

const daily = Forecast.series({
  requires: { day: Schema.Number, units: Schema.Number },
  time: $ => $.day, value: $ => $.units,
})
const data = Frame.fromRows(
  [2, 4, 3, 5, 4, 6].map((units, i) => ({ day: i + 1, units })),
)`
const model = (name: string, extra = "", types = "", tuning = false) => {
  const options = tuning ? types : ""
  const setup = options ? "\nconst tuning = { " + extra + " } satisfies " + options : ""
  return series(types) + setup + "\nclass Demand extends Forecast." + name +
    '("lab/Demand", {\n  ...daily, version: 1,' + (options ? " ...tuning," : extra ? " " + extra + "," : "") + "\n}) {}"
}
const run = (source: string, what: string) => source + `

const read = Effect.gen(function* () {
` + what + `
})
const result = await Effect.runPromise(read.pipe(Effect.provide(Frame.local)))
console.log(JSON.stringify(result))`
const predict = (name: string, extra: string, output: number[], types = "") =>
  example("Forecast." + name + (types ? " " + types : ""), run(model(name, extra, types === "Forecast" ? "" : types, types.endsWith("Options")),
    `  const model = yield* Demand.fit(data)
  const future = yield* model.predict({ horizon: 2 })
  const rows = yield* Frame.collect(future)
  return rows.map(row => Number(row.prediction.toFixed(2)))`), output)

export const forecastPrograms = [
  predict("Mean", "", [4, 4], "Forecast"),
  predict("Naive", "", [6, 6]),
  predict("Drift", "", [6.8, 7.6]),
  predict("MovingAverage", "window: 3", [5, 5]),
  predict("SeasonalNaive", "period: 2", [4, 6], "SeasonalOptions"),
  predict("Ses", "alpha: 0.5", [5, 5], "SesOptions"),
  predict("Holt", "alpha: 0.5, beta: 0.5", [6.37, 6.91], "HoltOptions"),
  predict("HoltWinters", "period: 2, alpha: 0.4, beta: 0.1, gamma: 0.2", [5, 7], "HoltWintersOptions"),
  predict("Arima", "order: [0, 1, 0], constant: true", [6.8, 7.6], "ArimaOptions"),
  example("SeriesOptions", `import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import type { SeriesOptions } from "@foldy/forecast"

const Row = Schema.Struct({ day: Schema.Number, units: Schema.Number })
const daily = {
  requires: Row.fields,
  time: $ => $.day, value: $ => $.units,
} satisfies SeriesOptions<typeof Row.fields>

const data = Frame.fromRows([{ day: 2, units: 7 }, { day: 1, units: 4 }])
const preview = data.pipe(
  Frame.orderBy($ => [daily.time($).asc()]),
  Frame.select($ => ({ observed: daily.value($) })),
)
const run = Frame.collect(preview).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(run)))`, [{ observed: 4 }, { observed: 7 }]),
  example("Forecast.series SeriesInput SeriesBuilder", `import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Forecast, type SeriesInput, type SeriesBuilder } from "@foldy/forecast"

const Row = Schema.Struct({ day: Schema.Number, units: Schema.Number })
const makeSeries: SeriesBuilder = Forecast.series
const daily = makeSeries({
  requires: Row.fields,
  time: Frame.field(Row, "day"), value: $ => $.units,
} satisfies SeriesInput<typeof Row.fields>)
class Demand extends Forecast.Naive("lab/Demand", {
  ...daily, version: 1,
}) {}
const data = Frame.fromRows([{ day: 1, units: 7 }, { day: 2, units: 4 }])
const read = data.pipe(Demand.fit, Effect.provide(Frame.local))
const model = await Effect.runPromise(read)
console.log(JSON.stringify([daily.time.name, model.lastTime]))`, ["day", 2]),
  example("Forecast.fit ForecastTotal", run(model("Naive", "", "ForecastTotal"),
    `  const model = yield* data.pipe(Forecast.fit(Demand))
  const Json = Schema.fromJsonString(Demand.Fitted)
  const encoded = yield* Schema.encodeEffect(Json)(model)
  const restored = yield* Schema.decodeUnknownEffect(Json)(encoded)
  const total: ForecastTotal = yield* Demand.total({ horizon: 2 }).pipe(
    Effect.provideService(Demand.Current, restored),
  )
  return [restored.parameters.method, total.startTime, total.endTime, total.prediction]`),
    ["naive", 7, 8, 12]),
  example("BacktestOptions", run(model("MovingAverage", "window: 2", "BacktestOptions"),
    `  const evaluate = (options: BacktestOptions) => Effect.gen(function* () {
    const report = yield* Demand.backtest(data, options)
    const rows = yield* Frame.collect(report.predictions)
    return {
      sizes: rows.map(row => row.trainSize),
      mae: report.metrics.mae,
      mase: report.metrics.mase,
    }
  })
  const schedule = { initial: 4, horizon: 1 }
  return {
    growing: yield* evaluate(schedule),
    fixed: yield* evaluate({ ...schedule, window: 2 }),
  }`), {
    growing: { sizes: [4, 5], mae: 0.75, mase: 0.5 },
    fixed: { sizes: [2, 2], mae: 0.75, mase: 0.75 },
  }),
  example("Forecast.backtest Backtest", run(model("Naive", "", "BacktestOptions Backtest"),
    `  const options: BacktestOptions = { initial: 3, horizon: 2 }
  const report: Backtest = yield* data.pipe(
    Forecast.backtest(Demand, options),
  )
  return {
    folds: report.folds, points: report.metrics.n,
    mae: report.metrics.mae, totals: report.totalMetrics.n,
    byLead: report.byHorizon.map(row => row.mae),
  }`), { folds: 2, points: 4, mae: 1.25, totals: 2, byLead: [1.5, 1] }),
  example("CheckedPrediction CheckedTotal", run(model("Naive", "", "CheckedPrediction CheckedTotal"),
    `  const report = yield* Demand.backtest(data, { initial: 3, horizon: 2 })
  const points: readonly CheckedPrediction[] = yield* Frame.collect(report.predictions)
  const totals: readonly CheckedTotal[] = yield* Frame.collect(report.totals)
  return {
    points: points.map(row => [row.origin, row.horizon, row.error]),
    totals: totals.map(row => [row.origin, row.error]),
  }`), { points: [[3, 1, 2], [3, 2, 1], [4, 1, -1], [4, 2, 1]], totals: [[3, 3], [4, 0]] }),
  example("ForecastConstructor ForecastModel", series("ForecastConstructor ForecastModel") + `

const build: ForecastConstructor<"mean"> = Forecast.Mean
type Row = Frame.Row<typeof data>
const demand: ForecastModel<"lab/Level", 1, Row, "mean"> =
  build("lab/Level", { ...daily, version: 1 })

const read = demand.fit(data).pipe(Effect.provide(Frame.local))
const model = await Effect.runPromise(read)
const forecast = Effect.gen(function* () {
  const next = yield* demand.predict({ horizon: 2 })
  const total = yield* demand.total({ horizon: 2 })
  const rows = yield* Frame.collect(next)
  return [model.parameters.level, rows.map(row => row.prediction), total.prediction]
}).pipe(Effect.provideService(demand.Current, model), Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(forecast)))`, [4, [4, 4], 8]),
  example("FittedForecast Prediction PredictOptions",
    run(model("Naive", "", "FittedForecast Prediction PredictOptions"),
    `  const model: FittedForecast<"lab/Demand", 1, "naive"> = yield* Demand.fit(data)
  const options: PredictOptions = { horizon: 2, confidence: 0.9 }
  const future = yield* model.predict(options)
  const rows: readonly Prediction[] = yield* Frame.collect(future)
  const total = yield* model.total(options)
  return { daily: rows.map(p => [p.time, p.horizon, p.prediction]), sum: total.prediction }`),
    { daily: [[7, 1, 6], [8, 2, 6]], sum: 12 }),
  example("ForecastSnapshot Parameters Method",
    run(model("Naive", "", "ForecastSnapshot Parameters Method"),
    `  const model = yield* Demand.fit(data)
  const saved: ForecastSnapshot<"lab/Demand", 1> =
    yield* Schema.encodeEffect(Demand.Fitted)(model)
  const inspect = (params: Parameters) => {
    const method: Method = params.method
    return [method, params.method === "naive" ? params.last : null]
  }
  return [saved.format, saved.version, inspect(saved.parameters)]`),
    ["foldy/forecast/1", 1, ["naive", 6]]),
  example("Accuracy ErrorMetrics", run(model("Naive", "", "Accuracy ErrorMetrics"),
    `  const report = yield* Demand.backtest(data, { initial: 3, horizon: 2 })
  const daily: Accuracy = report.metrics
  const total: ErrorMetrics = report.totalMetrics
  return { daily: daily.mae, scaled: daily.mase?.toFixed(2), total: total.mae }`),
    { daily: 1.25, scaled: "0.80", total: 1.5 }),
  example("FitMethod BacktestMethod", model("Naive", "", "FitMethod BacktestMethod") + `

function evaluate(engine: { fit: FitMethod; backtest: BacktestMethod }) {
  return Effect.gen(function* () {
    const score = yield* engine.backtest(data, Demand, { initial: 3, horizon: 2 })
    const model = yield* engine.fit(data, Demand)
    const total = yield* model.total({ horizon: 2 })
    return { previousErrors: score.totalMetrics.n, next: total.prediction }
  })
}
const task = evaluate(Forecast).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(task)))`, { previousErrors: 2, next: 12 }),
]
