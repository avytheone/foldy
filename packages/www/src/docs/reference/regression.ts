import { t } from "../ideas.ts"
import { describe } from "./concise.ts"
import { analysis, report } from "./stats-core.ts"
import { example } from "./program.ts"

const design = t("Supply at least one named predictor and a response. The intercept defaults to true and confidence to 0.95. Fit more complete rows than coefficients, including the intercept. Redundant predictors give `SingularDesign`. A smaller sample gives `InsufficientData`.",
  "Задайте хотя бы один именованный признак и отклик. По умолчанию свободный член включён, доверительный уровень равен 0,95. Полных строк нужно больше, чем коэффициентов с учётом свободного члена. Линейно зависимые признаки дают `SingularDesign`. Недостаток строк даёт `InsufficientData`.")
const covariance = t("`covariance` defaults to `\"classical\"`. Use `\"HC3\"` for standard errors robust to unequal residual variance. It keeps point estimates but changes inference. An observation with leverage near 1 can make HC3 undefined.",
  "По умолчанию `covariance` равна `\"classical\"`. Вариант `\"HC3\"` даёт стандартные ошибки, устойчивые к неодинаковой дисперсии остатков. Точечные оценки сохраняются, вывод меняется. При рычаге наблюдения, близком к 1, HC3 может быть неопределена.")
const families = t("`\"binomial\"` uses the logit link for a boolean or 0/1 response. `\"poisson\"` uses the log link for nonnegative safe integer counts. Only Poisson accepts a positive `exposure`, whose logarithm enters as an offset.",
  "Для `\"binomial\"` используется логит и отклик true/false или 0/1. Для `\"poisson\"` — логарифмическая связь и неотрицательные безопасные целые счётчики. Только пуассоновская модель принимает положительную `exposure`. Её логарифм входит в формулу с фиксированным коэффициентом 1.")
const solver = t("Iteratively reweighted least squares defaults to `maxIterations: 100` and `tolerance: 1e-10`. Use a positive safe integer and a tolerance strictly between 0 and 1. For `NoConvergence` inspect separation and predictor scales before increasing the iteration budget.",
  "Итеративно взвешенный метод наименьших квадратов по умолчанию использует `maxIterations: 100` и `tolerance: 1e-10`. Задайте положительное безопасное целое число итераций и допуск строго между 0 и 1. При `NoConvergence` проверьте разделимость классов и масштабы признаков, прежде чем увеличивать число итераций.")
const weights = t("Only fitted predictor names are allowed in `weights`. Unspecified weights, the `intercept` weight and `nullValue` default to zero. Use finite numbers and at least one nonzero weight. A nonzero intercept weight requires an intercept in the model.",
  "В `weights` допустимы только имена обученных признаков. Неуказанные веса, вес `intercept` и `nullValue` по умолчанию нулевые. Нужны конечные числа и хотя бы один ненулевой вес. Для ненулевого веса свободного члена он должен быть в модели.")
const estimate = t("Supply exactly the fitted predictor names and finite feature values. `confidence` inherits the fitted level. The default `interval: \"mean\"` targets the average response. `\"prediction\"` includes individual noise and requires classical OLS. Invalid combinations give `InvalidArgument`.",
  "Передайте ровно имена обученных признаков и их конечные значения. Уровень `confidence` наследуется от модели. По умолчанию `interval: \"mean\"` оценивает средний отклик. Вариант `\"prediction\"` учитывает индивидуальный шум и требует классического МНК. Неверные сочетания дают `InvalidArgument`.")
export const scoring = t("Scoring preserves input rows and their errors and services. Empty input yields no rows. At execution every used feature and output must be finite. Missing values can give `Frame.DataViolation`. Choose fresh output names to avoid `Frame.InvalidPlan` or a runtime collision. Check the actual source and expressions with `Frame.check` before using Polars.",
  "Применение модели сохраняет входные строки, их ошибки и сервисы. Пустой вход даёт пустой результат. Во время выполнения каждый используемый признак и результат должны быть конечными. Пропуски могут дать `Frame.DataViolation`. Для новых столбцов нужны свободные имена, иначе возможна `Frame.InvalidPlan` или конфликт при исполнении. Перед запуском на Polars проверьте источник и выражения через `Frame.check`.")

export const regression = {
  "Stats.ols": analysis("ols", "regression", "Stats.Ols OlsOptions OlsFit Stats.predict Stats.olsInfluence",
    t("Fit ordinary least squares to one numeric response. The keys returned by `predictors` name the coefficients in the result. Use `Stats.Ols` for a versioned declaration with a persistence codec.",
      "Подбирает линейную регрессию методом наименьших квадратов для одного числового отклика. Ключи `predictors` становятся именами коэффициентов. Для версионируемого объявления с кодеком используйте `Stats.Ols`."),
    "OlsFit<A, K>", design, covariance),
  OlsOptions: describe("regression", "Stats.ols ModelOptions OlsFields",
    "Choose a numeric response and a record of predictors. Use the same feature units when interpreting coefficients and scoring new rows.",
    "Задайте числовой отклик и набор признаков. При интерпретации коэффициентов и применении модели сохраняйте единицы измерения признаков.", { notes: [design, covariance] }),
  OlsFit: describe("regression", "Stats.ols RegressionFit Stats.contrast Stats.estimate",
    "The Gaussian fit includes residual error and goodness-of-fit measures. `rSquared` and its adjusted form are null when total variation is zero.",
    "Гауссовская модель содержит характеристики ошибки и качества подгонки. При нулевой общей вариации `rSquared` и скорректированный коэффициент равны `null`.", {
      notes: [t("With zero residual variance the likelihood, information criteria and F test are null. The classical F test is also absent under HC3. Use `Stats.wald` for joint restrictions with the fitted covariance.",
        "При нулевой остаточной дисперсии правдоподобие, информационные критерии и F-тест равны `null`. При HC3 классического F-теста также нет. Для совместных ограничений с оценённой ковариацией используйте `Stats.wald`.")],
    }),
  RegressionFit: describe("statistical-models", "OlsFit GlmFit Coefficient Stats.predict",
    "Shared regression report. The row type `A` records the input accepted for feature reuse, `K` the names of fitted predictors. `intercept` is null when the intercept is disabled. `dfResidual` counts complete rows minus fitted coefficients.",
    "Общий отчёт о регрессии. Тип `A` задаёт вход для повторного использования признаков, `K` — имена признаков при обучении. При отключённом свободном члене `intercept` равен `null`. Поле `dfResidual` равно числу полных строк за вычетом числа коэффициентов.", {
      notes: [t("Keep the original fitted value for inference or scoring. Copying the visible coefficient table loses the stored expressions and covariance. For round trips use a declared model’s `Fitted` codec.",
        "Для статистического вывода или прогнозов сохраните исходное значение модели. При копировании таблицы коэффициентов теряются выражения и ковариация. Для сериализации используйте кодек `Fitted` объявленной модели.")],
    }),
  Coefficient: describe("regression", "Stats.contrast RegressionFit ConfidenceInterval",
    "Estimate and standard error on the linear predictor scale. OLS uses t inference and GLMs an asymptotic normal reference. A zero standard error leaves `statistic` and `pValue` null. For a fitted coefficient the reference value is zero.",
    "Оценка и стандартная ошибка в шкале линейного предиктора. В МНК используется t-распределение, в GLM — асимптотическое нормальное приближение. При нулевой стандартной ошибке `statistic` и `pValue` равны `null`. Для отдельного коэффициента проверяется отличие от нуля."),
  "Stats.glm": analysis("glm", "generalized-models", "GlmOptions GlmFamily GlmFit Stats.Glm Stats.estimate",
    t("Fit a generalized linear model for binary events or counts. Keep `family` literal to constrain the response type and later prediction options.",
      "Подбирает обобщённую линейную модель для бинарных событий или счётчиков. Литеральный тип `family` ограничивает тип отклика и последующие параметры прогнозирования."),
    "GlmFit<A, K, F>", families, design, solver),
  GlmFamily: describe("generalized-models", "Stats.glm Stats.ols GlmOptions", families.en, families.ru),
  GlmOptions: describe("generalized-models", "Stats.glm GlmFamily ModelOptions",
    "`family` determines the response domain, link function and availability of an exposure column. The model includes an intercept by default.",
    "Поле `family` задаёт область значений отклика, функцию связи и возможность указать экспозицию. По умолчанию в модели есть свободный член.", { notes: [families, solver] }),
  GlmFit: describe("generalized-models", "Stats.glm RegressionFit Stats.estimate",
    "Read `iterations` for solver work, `deviance` and `nullDeviance` for comparison to a baseline, and `hasExposure` before scoring counts. Coefficients are on a link scale. Use `Stats.estimate` for a probability or expected count.",
    "Поле `iterations` показывает число итераций, `deviance` и `nullDeviance` позволяют сравнить модель с базовой. Перед прогнозом счётчиков проверьте `hasExposure`. Коэффициенты находятся в шкале функции связи. Вероятность или ожидаемое количество даёт `Stats.estimate`."),
  "Stats.olsInfluence": analysis("olsInfluence", "diagnostics", "InfluenceOptions OlsInfluence Influence Stats.ols",
    t("Fit OLS once and keep per-row diagnostics for investigating observations that can change the fitted line. Supply a stable, unique `key`.",
      "За один подбор МНК вычисляет построчную диагностику наблюдений, способных повлиять на линию регрессии. Укажите устойчивый уникальный `key`."), "OlsInfluence<A, K, Id>",
    design, t("The key participates in missing-value handling. Repeated keys among retained rows give `InvalidObservation`. Read the resulting diagnostics with `Frame.local` even when the training rows came from another executor.",
      "Ключ участвует в обработке пропусков. Повторы ключей среди оставшихся строк дают `InvalidObservation`. Для чтения полученной диагностики используйте `Frame.local`, даже если обучение читало данные через другой исполнитель.")),
  InfluenceOptions: describe("diagnostics", "Stats.olsInfluence Category OlsOptions",
    "Add a categorical observation identifier to OLS options. To join diagnostics back later, choose a row key that survives filtering and sorting.",
    "Добавляет к параметрам МНК категориальный идентификатор наблюдения. Для последующего соединения с диагностикой выберите ключ, сохраняющийся после фильтрации и сортировки."),
  OlsInfluence: describe("diagnostics", "Stats.olsInfluence OlsFit Influence",
    "`fit` supports ordinary OLS operations. `diagnostics` is a local frame of retained observations keyed by the supplied identifier. It is independent of the training source after fitting.",
    "Поле `fit` поддерживает обычные операции МНК. В `diagnostics` находится локальный фрейм оставшихся наблюдений с заданными идентификаторами. После обучения ему не нужен исходный источник."),
  Influence: describe("diagnostics", "Stats.olsInfluence OlsInfluence",
    "Residual equals observed minus fitted. Leverage describes the position in predictor space. The internally studentized residual, leave-one-out `pressResidual` and Cook’s distance can be null when leverage approaches one. Zero residual variance also makes studentization and Cook’s distance undefined.",
    "Остаток равен разности наблюдения и оценки. Рычаг характеризует положение в пространстве признаков. При рычаге около единицы внутренне стьюдентизированный остаток, остаток при исключении строки `pressResidual` и расстояние Кука могут быть `null`. При нулевой остаточной дисперсии также не определены стьюдентизация и расстояние Кука."),
  "Stats.contrast": describe("regression", "ContrastOptions Constraint Coefficient Stats.wald",
    "Estimate one linear combination of fitted coefficients and test it against a specified value. For example, weights 1 and −1 compare two slopes in compatible units.",
    "Оценивает одну линейную комбинацию коэффициентов и проверяет её против заданного значения. Например, веса 1 и −1 сравнивают два наклона в совместимых единицах.", {
      notes: [weights, t("This Effect needs the fit alone. It inherits the fitted confidence level and defaults to a two-sided test. Invalid weights yield `InvalidArgument`. Correlation between coefficient estimates is included in the standard error.",
        "Этому Effect нужна только обученная модель. Доверительный уровень наследуется от неё, по умолчанию проверка двусторонняя. Ошибочные веса дают `InvalidArgument`. Стандартная ошибка учитывает связь оценок коэффициентов.")],
    }),
  ContrastOptions: describe("regression", "Stats.contrast Constraint ConfidenceOptions",
    "Specify a coefficient combination, reference value and optional direction or confidence level. The estimate stays in coefficient units even for a GLM.",
    "Задаёт комбинацию коэффициентов, опорное значение и при необходимости направление или доверительный уровень. Для GLM оценка также остаётся в шкале коэффициентов.", { notes: [weights] }),
  Constraint: describe("regression", "Stats.wald Stats.contrast", weights.en, weights.ru),
  "Stats.wald": describe("regression", "WaldResult Constraint Stats.contrast",
    "Test one or more linear restrictions jointly, using the covariance stored in the regression fit. Supply a nonempty array of independent constraints.",
    "Совместно проверяет одно или несколько линейных ограничений с учётом ковариации, сохранённой при обучении. Передайте непустой массив независимых ограничений.", {
      notes: [weights, t("No executor is required. Empty constraints yield `InvalidArgument`. Dependent restrictions, more restrictions than coefficients or zero variance can give `SingularDesign`.",
        "Исполнитель не требуется. Пустой набор даёт `InvalidArgument`. Зависимые ограничения, превышение числа коэффициентов или нулевая дисперсия могут дать `SingularDesign`.")],
    }),
  WaldResult: describe("regression", "Stats.wald Constraint",
    "`df` counts the restrictions. OLS reports an F statistic with residual degrees of freedom in the denominator. A GLM reports a chi-square statistic and null `dfResidual`.",
    "Поле `df` считает ограничения. Для МНК возвращается F-статистика с остаточными степенями свободы в знаменателе. Для GLM — статистика χ² и `null` в `dfResidual`."),
  "Stats.estimate": describe("statistical-models", "EstimateOptions Estimate Stats.predict",
    "Compute a response and interval for one explicit feature vector. The Effect uses the fitted parameters directly, with no frame or executor.",
    "Считает отклик и интервал для одного явного вектора признаков. Effect использует готовые параметры модели без фрейма и исполнителя.", {
      notes: [estimate, t("Use the keys of `fit.coefficients`, even when the original fields had other names. For Poisson the exposure defaults to one unit. Supply a positive value in the training units for a total.",
        "Используйте ключи `fit.coefficients`, даже если исходные поля назывались иначе. Для Пуассона экспозиция по умолчанию равна одной единице. Для общего количества задайте положительное значение в единицах обучения.")],
    }),
  EstimateOptions: describe("statistical-models", "Stats.estimate RegressionFit", estimate.en, estimate.ru),
  Estimate: describe("statistical-models", "Stats.estimate ConfidenceInterval",
    "`estimate` and the interval are on the response scale. `linearPredictor` and `linkStandardError` are on the link scale. For a logistic regression compare the estimate to a probability threshold.",
    "Величина `estimate` и интервал находятся в шкале отклика, `linearPredictor` и `linkStandardError` — в шкале функции связи. В логистической регрессии с порогом вероятности сравнивайте `estimate`."),
  "Stats.predict": describe("statistical-models", "Scored Stats.estimate Stats.Ols Stats.Glm Stats.project",
    "Add a predicted response to each row as a lazy frame transformation. `fit` comes first in both forms. The literal `as` becomes the new column name.",
    "Добавляет предсказанный отклик к каждой строке ленивым преобразованием фрейма. В обеих формах первым идёт `fit`. Литерал `as` станет именем нового столбца.", {
      forms: "Stats.predict(fit, data, { as })\ndata.pipe(Stats.predict(fit, { as }))",
      resultType: "Frame<Scored<B, N>, E, R>",
      notes: [t("Reuse the original expressions on a compatible row, or supply `predictors` with exactly the fitted feature names for another shape. For a direct `Stats.ols` fit, reuse expects the training row type. Rebinding lets you omit the response column.",
        "Используйте исходные выражения на совместимой строке или укажите `predictors` с точными именами всех обученных признаков для другой формы строки. При прямом подборе через `Stats.ols` повторное использование ожидает тип обучающей строки. Новая привязка позволяет опустить отклик."),
        t("Reusing Poisson predictors reuses exposure. When rebinding you may supply a new positive exposure expression or rely on one unit. Omitting a required feature or changing exposure alone gives an invalid plan.",
          "При повторном использовании пуассоновских признаков сохраняется экспозиция. При новой привязке можно указать новое положительное выражение экспозиции или оставить единицу. Пропущенный признак или замена одной экспозиции даёт некорректный план."), scoring],
    }),
}

export const training = `Frame.fromRows([
  { x: 1, y: 3 }, { x: 2, y: 4 },
  { x: 3, y: 6 }, { x: 4, y: 9 },
])`
const formula = "{ response: $ => $.y, predictors: $ => ({ size: $.x }) }"
const inference = (symbols: string, operation: string, output: string, expected: unknown) =>
  example(symbols, `import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type ` + symbols.split(" ").slice(1).join(", type ") + ` } from "@foldy/stats"

const data = ` + training + `
const fit = await Effect.runPromise(data.pipe(
  Stats.ols(` + formula + `),
  Effect.provide(Frame.local),
))
` + operation + "\nconsole.log(JSON.stringify(" + output + "))", expected)

export const regressionPrograms = [
  report("Stats.ols OlsFit OlsOptions", training, formula,
    "Number(result.coefficients.size.estimate.toFixed(2))", 2, {
      settings: "type Row = Frame.Row<typeof data>",
      options: 'OlsOptions<Row, "size">', result: 'OlsFit<Row, "size">',
    }),
  report("Stats.glm GlmFit GlmOptions GlmFamily", training,
    "{\n  family, response: $ => $.y,\n  predictors: $ => ({ size: $.x }),\n}",
    "[result.family, result.n, result.hasExposure]", ["poisson", 4, false], {
      settings: `type Row = Frame.Row<typeof data>
const family = "poisson" satisfies GlmFamily`,
      options: 'GlmOptions<Row, "size", typeof family>', result: 'GlmFit<Row, "size", typeof family>',
    }),
  report("Stats.olsInfluence OlsInfluence InfluenceOptions Influence", training,
    "{\n  key: $ => $.x, response: $ => $.y,\n  predictors: $ => ({ size: $.x }),\n}",
    "\n  (await Effect.runPromise(Frame.collect(result.diagnostics).pipe(\n    Effect.provide(Frame.local),\n  ))).map((row: Influence<number>) => [row.key, Number(row.leverage.toFixed(1))])\n", [[1, 0.7], [2, 0.3], [3, 0.3], [4, 0.7]], {
      settings: "type Row = Frame.Row<typeof data>",
      options: 'InfluenceOptions<Row, "size", number>', result: 'OlsInfluence<Row, "size", number>',
    }),
  inference("Stats.contrast ContrastOptions", `const change: ContrastOptions<"size"> = { weights: { size: 2 } }
const comparison = await Effect.runPromise(Stats.contrast(fit, change))`,
    "Number(comparison.estimate.toFixed(2))", 4),
  inference("Stats.wald Constraint WaldResult", `const constraints: [Constraint<"size">, Constraint<"size">] = [
  { weights: { size: 1 } }, { intercept: 1, weights: {} },
]
const joint: WaldResult = await Effect.runPromise(Stats.wald(fit, constraints))`,
    "[joint.reference, joint.df, joint.dfResidual]", ["F", 2, 2]),
  inference("Stats.estimate EstimateOptions Estimate", `const at: EstimateOptions<"size", "gaussian"> = {
  predictors: { size: 5 }, interval: "prediction",
}
const point: Estimate = await Effect.runPromise(Stats.estimate(fit, at))`,
    "[point.interval, Number(point.estimate.toFixed(2))]", ["prediction", 10.5]),
  inference("Stats.predict Scored", `const next = Frame.fromRows([{ width: 5 }])
type Row = Frame.Row<typeof next>
const scored: Frame<Scored<Row, "expected">> = next.pipe(Stats.predict(fit, {
  as: "expected", predictors: $ => ({ size: $.width }),
}))
const rows = await Effect.runPromise(Frame.collect(scored).pipe(
  Effect.provide(Frame.local),
))`, "rows.map(r => [r.width, Number(r.expected.toFixed(2))])", [[5, 10.5]]),
  example("RegressionFit Coefficient ModelOptions", `import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type RegressionFit, type Coefficient } from "@foldy/stats"
import type { ModelOptions } from "@foldy/stats/adapter"

const data = ` + training + `
type Row = Frame.Row<typeof data>
const common: ModelOptions<Row, "size"> = { predictors: $ => ({ size: $.x }) }
const slope = (fit: RegressionFit<Row, "size">): Coefficient =>
  fit.coefficients.size

const read = Effect.gen(function* () {
  const fit = yield* Stats.ols(data, { ...common, response: $ => $.y })
  const count = yield* Stats.glm(data, {
    ...common, family: "poisson", response: $ => $.y,
  })
  return [fit, count].map(model => slope(model).estimate.toFixed(2))
})
console.log(JSON.stringify(await Effect.runPromise(read.pipe(
  Effect.provide(Frame.local),
))))`, ["2.00", "0.38"]),
  example("Fresh", `import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats } from "@foldy/stats"
import type { Fresh } from "@foldy/stats/adapter"

const data = ` + training + `
const fit = await Effect.runPromise(data.pipe(
  Stats.ols(` + formula + `), Effect.provide(Frame.local),
))
function score<A extends { width: number }>(rows: Frame<A> & Fresh<A, "score">) {
  const predict = Stats.predict(fit, {
    as: "score", predictors: ($: Frame.Fields<{ width: number }>) => ({ size: $.width }),
  })
  return predict(rows)
}
const plan = score(Frame.fromRows([{ width: 5 }]))
const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
const rows = await Effect.runPromise(read)
console.log(JSON.stringify(rows.map(r => r.score.toFixed(2))))`, ["10.50"]),
]
