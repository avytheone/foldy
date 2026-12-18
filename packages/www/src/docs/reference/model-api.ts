import { t } from "../ideas.ts"
import { describe } from "./concise.ts"
import { scoring, training } from "./regression.ts"
import { example } from "./program.ts"

const declaration = t("Pick a nonblank id and a positive safe integer `version`. Invalid identity throws `StatsError` synchronously. Separate the decoded fields needed later (`requires`) from the additional training fields (`trainOnly`). These schemas guide types and snapshot compatibility. Validate external data at the source.",
  "Выберите непустой идентификатор и положительное безопасное целое `version`. Ошибка идентичности синхронно выбрасывает `StatsError`. Отделите декодированные поля, необходимые при применении (`requires`), от дополнительных полей обучения (`trainOnly`). Схемы задают типы и совместимость снимков. Проверяйте внешние данные на входе.")
const fit = t("`Model.fit(frame)` returns an Analysis. Each run reads the frame with its executor and fits in memory. `Model.Fitted` is a Schema codec. Accessing it prepares the formula synchronously and can throw for invalid settings. The fit path reports preparation errors through Effect.",
  "Вызов `Model.fit(frame)` возвращает Analysis. Каждый запуск читает фрейм через его исполнитель и обучает модель в памяти. Поле `Model.Fitted` — кодек Schema. Обращение к нему синхронно подготавливает формулу и при неверных настройках может выбросить исключение. При обучении ошибки подготовки попадают в Effect.")
const predict = t("The fitted value’s `model.predict(data)` produces a lazy frame with a new column (`as` defaults to `\"prediction\"`). Calling `Model.predict(data)` on the class returns an Effect that reads `Model.Current` to choose the fit. Neither call fetches rows.",
  "Вызов `model.predict(data)` у обученной модели даёт ленивый фрейм с новым столбцом. По умолчанию `as` равно `\"prediction\"`. Вызов `Model.predict(data)` у класса возвращает Effect, который выбирает модель через `Model.Current`. Оба вызова оставляют чтение строк на потом.")
const persist = t("Use `Schema.fromJsonString(Model.Fitted)` for JSON. Decoding validates the snapshot and restores local bindings. Plain JSON of a fitted value loses the formula. Version the declaration when units, meaning or features change. Keep unrelated models on separate service keys.",
  "Для JSON используйте `Schema.fromJsonString(Model.Fitted)`. Декодирование проверяет снимок и восстанавливает локальные привязки. Обычная сериализация обученного значения теряет формулу. При изменении единиц, смысла или признаков обновите версию. Разным моделям дайте отдельные ключи сервисов.")
const rows = t("Use one or more numeric predictors. The intercept defaults to true, confidence to 0.95 and missing to `\"drop\"`. The complete rows must outnumber the fitted coefficients. A rank-deficient design cannot be fit. See `SampleOptions` for the input limit.",
  "Задайте хотя бы один числовой признак. По умолчанию свободный член включён, доверительный уровень равен 0,95, режим пропусков — `\"drop\"`. Полных строк должно быть больше, чем коэффициентов. Для подбора нужен полный ранг матрицы признаков. Ограничение входа описано в `SampleOptions`.")
const projection = t("Call `model.project(data)` on a fitted value for a lazy frame with all declared axes, or provide `Model.Current` and yield `Model.project(data)` on the class. New rows need only the scoring features. Use `Stats.project` to select fewer axes or rebind features.",
  "Вызовите `model.project(data)` у готовой модели для ленивого фрейма со всеми объявленными осями или предоставьте `Model.Current` и выполните `yield* Model.project(data)` у класса. Новым строкам нужны только признаки. Для подмножества осей или новой привязки признаков используйте `Stats.project`.")
const pcaRows = t("`rowOrder` is a nonempty tuple of order keys that together uniquely identify every training row. Duplicates, missing keys and nonfinite or missing feature values give `InvalidObservation`. No rows are silently dropped. Need at least two rows and more than `scale.ddof`. Constant features give `ConstantSample`.",
  "Непустой кортеж ключей `rowOrder` должен однозначно задавать каждую строку обучения. Повторы, пропуски ключей, неконечные или пропущенные признаки дают `InvalidObservation`. Автоматического исключения строк нет. Нужно хотя бы две строки и больше, чем `scale.ddof`. Постоянный признак даёт `ConstantSample`.")
const pcaAxes = t("Supply unique, nonempty `axes` names in order of decreasing eigenvalue. Request at most as many axes as features. Z-score scaling defaults to `ddof: 1`. Orient each axis by making the first loading above the absolute tolerance (default 1e-8) positive. Tolerance must be in [0, 1).",
  "Укажите разные непустые имена `axes` в порядке убывания собственного значения. Осей должно быть не больше, чем признаков. Стандартизация по умолчанию использует `ddof: 1`. Знак оси выбирается так, чтобы первая нагрузка с модулем выше допуска была положительной. Допуск лежит в [0, 1), по умолчанию 1e-8.")

export const modelApi = {
  "Stats.Ols": describe("statistical-models", "OlsModel NamedOls Stats.ols Stats.fit ModelDefinition",
    "Declare a versioned linear regression class. Put the numeric outcome in `trainOnly` so future rows can omit it. Predictors see only `requires`. The covariance defaults to classical, with HC3 available.",
    "Объявляет версионируемый класс линейной регрессии. Поместите числовой отклик в `trainOnly`, чтобы исключить его из будущих строк. Признакам доступны только поля `requires`. По умолчанию ковариация классическая, доступен вариант HC3.", {
      keywords: "OLS Sales.fit Sales.predict model.predict Sales.Fitted обучение сохранить JSON",
      notes: [declaration, rows, fit, predict, persist],
    }),
  "Stats.Glm": describe("statistical-models", "GlmModel NamedGlm Stats.glm GlmFamily Stats.fit",
    "Declare logistic regression (`\"binomial\"` for booleans or 0/1) or Poisson regression (`\"poisson\"` for counts). A positive Poisson exposure belongs in `requires` because scoring needs it too.",
    "Объявляет логистическую регрессию (`\"binomial\"` для логических значений или 0/1) либо пуассоновскую (`\"poisson\"` для счётчиков). Положительная экспозиция Пуассона входит в `requires`, она нужна и для прогнозирования.", {
      notes: [declaration, rows, t("The solver uses at most 100 iterations and tolerance 1e-10 by default. See `Stats.glm` for convergence and input constraints.",
        "По умолчанию решатель выполняет до 100 итераций с допуском 1e-10. Условия сходимости и ограничения входа см. в `Stats.glm`."), fit, predict, persist],
    }),
  "Stats.Pca": describe("statistical-models", "PcaModel NamedPca Stats.pca Stats.project",
    "Declare a reusable principal component analysis. Put identifiers used only for training order in `trainOnly` and the numeric measures in `requires`.",
    "Объявляет повторно используемую модель главных компонент. Поместите идентификаторы для порядка обучения в `trainOnly`, а числовые измерения в `requires`.", {
      notes: [declaration, pcaRows, pcaAxes, fit, projection, persist],
    }),
  "Stats.fit": describe("fit-and-save", "ModelDefinition Definition Stats.Ols Stats.Pca Forecast.series",
    "Run the `fit` method of a declaration in either argument order supported by a frame pipeline. The definition fixes the training row and the inferred model type.",
    "Вызывает метод `fit` объявления напрямую или в конвейере фрейма. Объявление задаёт тип обучающей строки и выводимый тип модели.", {
      forms: "Stats.fit(data, Model)\ndata.pipe(Stats.fit(Model))\nModel.fit(data)",
      resultType: "Analysis<M, E, R>",
      notes: [fit, t("The declaration controls minimum rows, missing data and fitting errors. Training does not install the result as `Current`. Pass the value explicitly or supply the appropriate service.",
        "Минимум строк, пропуски и ошибки подбора определяет объявление. Обучение не устанавливает результат как `Current`. Передайте значение явно или предоставьте соответствующий сервис.")],
    }),
  ModelDefinition: describe("fit-and-save", "Stats.fit Current Definition Stats.Ols",
    "Static contract of a versioned model. `I` and `V` identify it, `A` describes training rows, `M` the live fitted value and `S` its encoded snapshot. Extend the returned class and use the static members directly.",
    "Статический контракт версионируемой модели. Параметры `I` и `V` задают идентичность, `A` — обучающие строки, `M` — готовую модель, `S` — закодированный снимок. Наследуйте полученный класс и используйте его статические члены.", { notes: [fit, persist] }),
  Current: describe("statistical-models", "ModelDefinition Stats.fit NamedOls",
    "Type of the Effect requirement for an application-selected fit. Provide the concrete class’s `Current` key with `Effect.provideService` or a Layer. Use `yield* Model.Current` to obtain the value. No global selection is changed by training.",
    "Тип требования Effect для модели, выбранной приложением. Предоставьте ключ `Current` конкретного класса через `Effect.provideService` или Layer. Значение доступно через `yield* Model.Current`. Обучение не меняет глобальное состояние.", { notes: [t(
      "The service key contains the model kind, id and version. Two declarations can share this key even when their selectors compute different quantities. Version the unit and target with the declaration. For side-by-side comparisons, call each fitted value directly.",
      "Ключ сервиса содержит вид модели, идентификатор и версию. Он может совпасть у двух объявлений, даже если их селекторы вычисляют разные величины. При смене единиц или целевой переменной измените версию. Для сравнения вызывайте методы самих обученных моделей."), predict] }),
  OlsModel: describe("fit-and-save", "Stats.Ols NamedOls ModelDefinition",
    "Static side of a declared OLS class. `X` contains the required scoring fields and `T` the additional training fields. `K` names predictors and `N` the output column.",
    "Статическая сторона класса МНК. Тип `X` содержит поля применения, `T` — дополнительные поля обучения. Параметр `K` задаёт имена признаков, `N` — выходной столбец.", { notes: [fit, predict] }),
  GlmModel: describe("statistical-models", "Stats.Glm NamedGlm ModelDefinition",
    "Static side of a declared GLM. The family `F` determines the response domain. Training needs `X & T`, prediction needs `X` and a free output name `N`.",
    "Статическая сторона класса GLM. Семейство `F` определяет допустимый отклик. Для обучения нужен `X & T`, для применения — `X` и свободное выходное имя `N`.", { notes: [fit, predict] }),
  PcaModel: describe("statistical-models", "Stats.Pca NamedPca ModelDefinition",
    "Static side of a declared PCA. `P` names the features and `K` the axes. `project` reads the fitted model from Effect and leaves frame execution for later.",
    "Статическая сторона класса PCA. Параметр `P` задаёт имена признаков, `K` — осей. Метод `project` получает модель через Effect и оставляет выполнение фрейма на потом.", { notes: [fit, projection] }),
  NamedOls: describe("statistical-models", "Stats.Ols OlsFit Stats.predict",
    "A fitted OLS value tied to the declaring class. Inspect coefficients directly, encode with the matching codec or call the bound `predict` without a model service.",
    "Результат МНК, связанный с классом объявления. Можно читать коэффициенты, кодировать согласованным кодеком и вызывать привязанный `predict` без сервиса модели.", { notes: [predict, scoring] }),
  NamedGlm: describe("statistical-models", "Stats.Glm GlmFit Stats.estimate",
    "A fitted GLM with declaration identity and a bound `predict`. Predictions are probabilities or expected counts on the response scale.",
    "Обученная GLM с идентичностью объявления и привязанным `predict`. Прогнозы выражены в вероятностях или ожидаемых количествах в шкале отклика.", { notes: [predict, scoring] }),
  NamedPca: describe("statistical-models", "Stats.Pca PcaFit Stats.project",
    "A fitted PCA with declaration identity, stored training scales and a bound `project` operation for the declared axes.",
    "Обученная PCA с идентичностью объявления, сохранёнными масштабами обучения и привязанным методом `project` для объявленных осей.", { notes: [projection, scoring] }),
  "Stats.pca": describe("resampling", "PcaOptions PcaFit Stats.Pca Stats.project Analysis",
    "Standardize named features and fit principal axes of their correlation matrix. `columns` defines the feature names. `axes` determines the output keys.",
    "Стандартизирует именованные признаки и находит главные оси их корреляционной матрицы. Поле `columns` задаёт имена признаков, `axes` — ключи результата.", {
      forms: "Stats.pca(data, options)\ndata.pipe(Stats.pca(options))",
      resultType: "Analysis<PcaFit<A, C, K>, E, R>",
      notes: [pcaRows, pcaAxes, t("The executor reads the projection, then fitting and sorting run in memory. `maxRows` bounds the input and defaults to no cap. Unstable decompositions can fail with `NumericRange` or `NoConvergence`.",
        "Исполнитель читает проекцию, затем сортировка и подбор проходят в памяти. Предел `maxRows` ограничивает вход, по умолчанию ограничения нет. При неустойчивом разложении возможны `NumericRange` или `NoConvergence`.")],
    }),
  PcaOptions: describe("resampling", "Stats.pca PcaInput Stats.Pca",
    "Set feature expressions, deterministic training order and component names. The only supported constant-column policy is rejection.",
    "Задаёт выражения признаков, однозначный порядок обучения и имена компонент. Для постоянных столбцов поддерживается только отказ.", { notes: [pcaRows, pcaAxes] }),
  PcaFit: describe("resampling", "Stats.pca PcaAxis Stats.project",
    "`spectrum` contains the full eigenvalue sequence. `axes` contains the requested named components. The fit keeps feature transforms so new rows can use training centers and scales.",
    "Поле `spectrum` содержит весь спектр собственных значений, `axes` — запрошенные именованные компоненты. Модель сохраняет преобразования признаков для применения центров и масштабов обучения к новым строкам."),
  PcaAxis: describe("resampling", "Stats.pca PcaFit",
    "`loadings` maps feature names to the weights of one standardized component. Divide its `eigenvalue` by the sum of the full spectrum for the explained share. Nearly equal eigenvalues can make individual directions unstable.",
    "Поле `loadings` сопоставляет именам признаков веса одной стандартизированной компоненты. Для доли объяснённой дисперсии разделите `eigenvalue` на сумму всего спектра. При близких собственных значениях отдельные направления могут быть неустойчивыми."),
  "Stats.project": describe("resampling", "Stats.pca PcaFit Scored Stats.Pca",
    "Add scores along a nonempty subset of fitted principal axes. Use distinct fitted axis names that are absent from the input. The output type retains the requested keys.",
    "Добавляет координаты по непустому подмножеству обученных главных осей. Выберите разные имена осей, отсутствующие во входе. Тип результата сохраняет выбранные ключи.", {
      forms: "Stats.project(fit, data, { axes })\ndata.pipe(Stats.project(fit, { axes }))",
      notes: [t("Reuse the original expressions or pass `columns` covering exactly the fitted features on a new row type. Each score is a weighted sum using training means and scales. A missing feature name in the mapping gives an invalid plan.",
        "Используйте исходные выражения или задайте `columns` ровно для всех обученных признаков на новом типе строки. Координата — взвешенная сумма с центрами и масштабами обучения. Отсутствие имени признака в привязке даёт некорректный план."), scoring],
    }),
}

const modelSetup = (include = "") => `import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Stats } from "@foldy/stats"` + (include ? "\n" + include : "") + `

const data = ` + training
const declared = modelSetup()
const cost = `
class Cost extends Stats.Ols("lab/Cost", {
  version: 1, requires: { x: Schema.Number }, trainOnly: { y: Schema.Number },
  predictors: $ => ({ size: $.x }), response: $ => $.y,
}) {}
`
const linear = declared + cost
const components = `import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats } from "@foldy/stats"

const data = Frame.fromRows([
  { id: 1, x: 1, y: 3 }, { id: 2, x: 2, y: 5 }, { id: 3, x: 3, y: 7 },
])
const fit = await Effect.runPromise(data.pipe(
  Stats.pca({
    columns: $ => ({ a: $.x, b: $.y }), rowOrder: ["id"], axes: ["pc1"],
  }),
  Effect.provide(Frame.local),
))`

export const modelApiPrograms = [
  example("Stats.Ols", linear + `
const read = Effect.gen(function* () {
  const model = yield* Cost.fit(data)
  const Json = Schema.fromJsonString(Cost.Fitted)
  const saved = yield* Schema.encodeEffect(Json)(model)
  const restored = yield* Schema.decodeUnknownEffect(Json)(saved)
  const next = Frame.fromRows([{ x: 5 }])
  const rows = yield* Frame.collect(restored.predict(next))
  return rows.map(row => Number(row.prediction.toFixed(2)))
})
console.log(JSON.stringify(await Effect.runPromise(read.pipe(
  Effect.provide(Frame.local),
))))`, [10.5]),
  example("Stats.fit", linear + `
const read = Effect.gen(function* () {
  const model = yield* data.pipe(Stats.fit(Cost))
  const next = Frame.fromRows([{ x: 5 }])
  const plan = yield* Cost.predict(next).pipe(
    Effect.provideService(Cost.Current, model),
  )
  const rows = yield* Frame.collect(plan)
  return rows.map(row => Number(row.prediction.toFixed(2)))
})
console.log(JSON.stringify(await Effect.runPromise(read.pipe(
  Effect.provide(Frame.local),
))))`, [10.5]),
  example("Stats.Glm", declared + `
class Visits extends Stats.Glm("lab/Visits", {
  version: 1, requires: { x: Schema.Number }, trainOnly: { y: Schema.Number },
  family: "poisson", predictors: $ => ({ size: $.x }), response: $ => $.y,
  as: "visits",
}) {}

const read = Effect.gen(function* () {
  const model = yield* Visits.fit(data)
  const next = Frame.fromRows([{ x: 2 }, { x: 3 }])
  const rows = yield* Frame.collect(next.pipe(model.predict))
  return rows.map(row => Number(row.visits.toFixed(2)))
})
console.log(JSON.stringify(await Effect.runPromise(read.pipe(
  Effect.provide(Frame.local),
))))`, [4.17, 6.09]),
  example("Stats.Pca", declared + `
class Size extends Stats.Pca("lab/Size", {
  version: 1, requires: { x: Schema.Number, y: Schema.Number },
  trainOnly: { id: Schema.Number }, columns: $ => ({ x: $.x, y: $.y }),
  rowOrder: ["id"], axes: ["size"],
}) {}

const read = Effect.gen(function* () {
  const ordered = Frame.fromRows([
    { id: 1, x: 1, y: 3 }, { id: 2, x: 2, y: 4 },
    { id: 3, x: 3, y: 6 }, { id: 4, x: 4, y: 9 },
  ])
  const model = yield* Size.fit(ordered)
  const rows = yield* Frame.collect(model.project(data))
  return rows.map(row => Number(row.size.toFixed(2)))
})
console.log(JSON.stringify(await Effect.runPromise(read.pipe(
  Effect.provide(Frame.local),
))))`, [-1.49, -0.67, 0.41, 1.76]),
  example("Stats.pca", components + `
console.log(JSON.stringify(Number(fit.axes.pc1.eigenvalue.toFixed(2))))`, 2),
  example("Stats.project", components + `
const other = Frame.fromRows([{ width: 2, length: 5 }])
const result = other.pipe(
  Stats.project(fit, {
    axes: ["pc1"], columns: $ => ({ a: $.width, b: $.length }),
  }),
  Frame.collect, Effect.provide(Frame.local),
)
const rows = await Effect.runPromise(result)
console.log(JSON.stringify(rows.map(r => Number(r.pc1.toFixed(2)))))`, [0]),
  example("Current Definition", modelSetup(`import type { Current } from "@foldy/stats"
import type { Definition } from "@foldy/stats/adapter"`) + cost + `
type Model = typeof Cost.Fitted.Type
const train: Definition<Frame.Row<typeof data>, Model> = Cost
const choose: Effect.Effect<Model, never, Current<Model>> = Cost.Current
const read = Effect.gen(function* () {
  const instance = yield* train.fit(data)
  const active = yield* choose.pipe(Effect.provideService(Cost.Current, instance))
  return active === instance
})
console.log(JSON.stringify(await Effect.runPromise(read.pipe(
  Effect.provide(Frame.local),
))))`, true),
  example("ModelDefinition", modelSetup('import type { ModelDefinition } from "@foldy/stats"') + cost + `
function save<I extends string, V extends number, A extends object, M, S>(
  declaration: ModelDefinition<I, V, A, M, S>, model: M,
) {
  return Schema.encodeEffect(declaration.Fitted)(model)
}

const read = Effect.gen(function* () {
  const model = yield* Cost.fit(data)
  const saved = yield* save(Cost, model)
  return [saved.id, saved.version]
})
console.log(JSON.stringify(await Effect.runPromise(read.pipe(
  Effect.provide(Frame.local),
))))`, ["lab/Cost", 1]),
  example("OlsModel NamedOls", modelSetup('import type { OlsModel, NamedOls } from "@foldy/stats"') + cost + `
type X = { readonly x: number }
type Y = { readonly y: number }
const spec: OlsModel<"lab/Cost", 1, X, Y, "size", "prediction"> = Cost
const read = spec.fit(data).pipe(Effect.provide(Frame.local))
const model: NamedOls<"lab/Cost", 1, X, "size", "prediction"> =
  await Effect.runPromise(read)
console.log(JSON.stringify(model.coefficients.size.estimate.toFixed(2)))`, "2.00"),
  example("GlmModel NamedGlm", modelSetup('import type { GlmModel, NamedGlm } from "@foldy/stats"') + `
type X = { readonly x: number }
type Y = { readonly y: number }
const visits: GlmModel<"lab/Visits", 1, X, Y, "size", "n", "poisson"> =
  Stats.Glm("lab/Visits", {
    version: 1, family: "poisson", as: "n",
    requires: { x: Schema.Number }, trainOnly: { y: Schema.Number },
    predictors: $ => ({ size: $.x }), response: $ => $.y,
  })
const read = visits.fit(data).pipe(Effect.provide(Frame.local))
const model: NamedGlm<"lab/Visits", 1, X, "size", "n", "poisson"> =
  await Effect.runPromise(read)
const next = Frame.fromRows([{ x: 2 }])
const explicit = model.predict(next)
const current = await Effect.runPromise(visits.predict(next).pipe(
  Effect.provideService(visits.Current, model),
))
const score = Frame.collect(explicit).pipe(Effect.provide(Frame.local))
const other = Frame.collect(current).pipe(Effect.provide(Frame.local))
const [a, b] = await Effect.runPromise(Effect.all([score, other]))
console.log(JSON.stringify([model.family, model.n, a[0]!.n === b[0]!.n]))`, ["poisson", 4, true]),
  example("PcaModel NamedPca", `import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type PcaModel, type NamedPca } from "@foldy/stats"

type X = { readonly x: number, readonly y: number }
type Order = { readonly id: number }
const size: PcaModel<"lab/Size", 1, X, Order, "x" | "y", "pc1"> =
  Stats.Pca("lab/Size", {
    version: 1, requires: { x: Schema.Number, y: Schema.Number },
    trainOnly: { id: Schema.Number }, rowOrder: ["id"], axes: ["pc1"],
    columns: $ => ({ x: $.x, y: $.y }),
  })
const rows = Frame.fromRows([
  { id: 1, x: 1, y: 3 }, { id: 2, x: 2, y: 5 }, { id: 3, x: 3, y: 7 },
])
const read = size.fit(rows).pipe(Effect.provide(Frame.local))
const model: NamedPca<"lab/Size", 1, X, "x" | "y", "pc1"> =
  await Effect.runPromise(read)
const next = Frame.fromRows([{ x: 2, y: 5 }])
const current = await Effect.runPromise(size.project(next).pipe(
  Effect.provideService(size.Current, model),
))
const [a, b] = await Effect.runPromise(Effect.all([
  Frame.collect(model.project(next)), Frame.collect(current),
]).pipe(Effect.provide(Frame.local)))
console.log(JSON.stringify([model.axes.pc1.eigenvalue.toFixed(2), a[0]!.pc1, b[0]!.pc1]))`, ["2.00", 0, 0]),
  example("PcaOptions PcaFit PcaAxis PcaInput", `import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type PcaOptions, type PcaFit, type PcaAxis } from "@foldy/stats"
import type { PcaInput } from "@foldy/stats/adapter"

const rows = Frame.fromRows([
  { id: 1, x: 1, y: 3 }, { id: 2, x: 2, y: 5 }, { id: 3, x: 3, y: 7 },
])
type Row = Frame.Row<typeof rows>
type Feature = "a" | "b"
const byName: PcaOptions<Row, Feature, "pc1"> = {
  columns: $ => ({ a: $.x, b: $.y }), rowOrder: ["id"], axes: ["pc1"],
}
const train = (options: PcaInput<Row, Feature, "pc1">) =>
  Stats.pca(rows, options).pipe(Effect.provide(Frame.local))
const fit: PcaFit<Row, Feature, "pc1"> = await Effect.runPromise(train(byName))
const axis: PcaAxis<Feature> = fit.axes.pc1
console.log(JSON.stringify(axis.eigenvalue.toFixed(2)))`, "2.00"),
]
