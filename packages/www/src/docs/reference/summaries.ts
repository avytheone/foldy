import { t } from "../ideas.ts"
import { describe } from "./concise.ts"
import { analysis, report } from "./stats-core.ts"
import { example } from "./program.ts"

const correction = t("`ddof` is a nonnegative safe integer. The divisor is `n - ddof`. Use the default 1 for a sample estimate or 0 to describe the entire observed population.",
  "Параметр `ddof` — неотрицательное безопасное целое. Делитель равен `n - ddof`. Для выборочной оценки оставьте единицу по умолчанию. Чтобы описать всю наблюдаемую совокупность, задайте ноль.")
const supports = t("`normal` accepts finite numbers. `logNormal`, `gamma` and `weibull` require positive values, `exponential` accepts zero too. `beta` needs values strictly between 0 and 1. Use nonnegative safe integer counts for `poisson`, 0/1 or booleans for `bernoulli`. For Poisson the fitted mean must also be at most 100,000,000 or the law constructor gives `InvalidArgument`.",
  "Для `normal` допустимы конечные числа. Для `logNormal`, `gamma` и `weibull` нужны положительные значения, для `exponential` допустим и ноль. Семейство `beta` требует значения строго между 0 и 1. Для `poisson` берите неотрицательные безопасные целые числа, для `bernoulli` — 0 и 1 или логические значения. Для Пуассона среднее также не должно превышать 100 000 000, иначе конструктор распределения даст `InvalidArgument`.")
const corr = t("Pearson (default) measures linear association. Spearman uses average ranks for ties. Kendall’s tau-b compares concordant and discordant pairs, taking ties into account.",
  "Коэффициент Пирсона по умолчанию измеряет линейную связь. Для Спирмена совпадающим значениям присваивают средние ранги. Коэффициент τ-b Кендалла сопоставляет согласованные и несогласованные пары с поправкой на совпадения.")
const resampling = t("By default each resample makes as many draws as there are distinct clusters, with replacement. Override the number of draws with a positive `sampling.count`. `resamples` defaults to 5000 and ranges from 1 to 4,294,967,295. Set `interval.confidence` strictly between 0 and 1 (default 0.95). The interval uses linearly interpolated percentiles.",
  "Число извлечений в одной повторной выборке задаёт положительный `sampling.count`. По умолчанию оно равно числу разных кластеров, отбор идёт с возвращением. Повторов `resamples` по умолчанию 5000, допустимо от 1 до 4 294 967 295. Уровень `interval.confidence` лежит строго между 0 и 1, по умолчанию 0,95. Границы интервала вычисляются линейной интерполяцией процентилей.")
const seed = t("Clusters are indexed in order of first appearance. Keep row order, options and `random.seed` fixed to reproduce the interval. The local xorshift32 generator uses a nonzero unsigned 32-bit seed (default 1), independent of Effect’s Random service.",
  "Кластеры нумеруются в порядке первого появления. Для воспроизведения границ сохраните порядок строк, параметры и `random.seed`. У локального генератора xorshift32 ненулевое беззнаковое 32-битное начальное значение, по умолчанию 1. От сервиса Random в Effect он не зависит.")

export const summaries = {
  "Stats.describe": analysis("describe", "describe-sample", "DescribeOptions Description Stats.empirical Stats.histogram",
    t("Describe one numeric measurement with location, spread and shape statistics. Read `n` and `dropped` before comparing two summaries.",
      "Описывает положение, разброс и форму распределения одной числовой величины. Прежде чем сравнивать две сводки, посмотрите на `n` и `dropped`."), "Description",
    correction, t("At least one complete observation is required. With `n <= ddof` the mean and quartiles remain available but variance, standard deviation and standard error are null. Quartiles interpolate between neighboring sorted values.",
      "Нужно хотя бы одно полное наблюдение. При `n <= ddof` среднее и квартили доступны, а дисперсия, стандартное отклонение и стандартная ошибка равны `null`. Квартили интерполируются между соседними значениями в отсортированном ряду."),
    t("Pass `{ value: $ => $.x }`, `{ value: field, ddof: 0 }` or just a numeric field optic. The frame type supplies the selector’s row type.",
      "Передайте `{ value: $ => $.x }`, `{ value: field, ddof: 0 }` или просто оптику числового поля. Тип строки селектора выводится из фрейма.")),
  DescribeOptions: describe("describe-sample", "Stats.describe Description SampleOptions",
    "Choose the degrees of freedom subtracted when calculating variance. The `value` selector and sample controls come from the method’s other parameter types.",
    "Задаёт число степеней свободы, вычитаемое при расчёте дисперсии. Селектор `value` и настройки выборки добавляют другие типы аргумента метода.", { notes: [correction] }),
  Description: describe("describe-sample", "Stats.describe DescribeOptions SampleSize",
    "A numerical summary. `iqr` is Q3 minus Q1. `mad` is the unscaled median absolute deviation from the median. `standardError` divides the standard deviation by √n.",
    "Числовая сводка. `iqr` равен разности третьего и первого квартилей. `mad` — медиана абсолютных отклонений от медианы без пересчёта масштаба. `standardError` равна стандартному отклонению, делённому на √n.", {
      notes: [t("Adjusted skewness requires at least three observations, adjusted excess kurtosis at least four. Both are null when spread is zero.",
        "Для скорректированной асимметрии нужно минимум три наблюдения, для скорректированного эксцесса — четыре. При нулевом разбросе оба поля равны `null`.")],
    }),
  "Stats.empirical": analysis("empirical", "distributions", "EmpiricalDistribution Stats.describe Stats.fitDistribution",
    t("Keep a sorted sample for repeated probability and observed-quantile queries without choosing a parametric family.",
      "Сохраняет отсортированную выборку для многократных запросов вероятности и наблюдаемых квантилей без выбора семейства распределений."),
    "EmpiricalDistribution", t("One complete observation is enough. `quantile(0.5)` for [2, 8] gives 2. Interpolating the same two values with `Stats.describe` gives a median of 5.",
      "Достаточно одного полного наблюдения. Для [2, 8] вызов `quantile(0.5)` даёт 2. Интерполяция в `Stats.describe` на тех же данных даёт медиану 5.")),
  EmpiricalDistribution: describe("distributions", "Stats.empirical Stats.describe ProbabilityDistribution",
    "`cdf(x)` counts the fraction at or below x and `survival(x)` the fraction strictly above it. Ties move together. Both return NaN at NaN.",
    "Вызов `cdf(x)` даёт долю значений до x включительно, а `survival(x)` — долю строго больших. Совпадающие наблюдения входят вместе. Для NaN обе функции дают NaN.", {
      notes: [t("`quantile(p)` returns an Effect. For p in [0, 1] it picks the first observed value whose cumulative frequency reaches p. The endpoints give the extremes. An invalid probability yields `StatsError`.",
        "Вызов `quantile(p)` возвращает Effect. При p от 0 до 1 выбирается первое наблюдаемое значение, накопленная частота которого достигла p. На концах получаем минимум и максимум. Недопустимая вероятность даёт `StatsError`.")],
    }),
  "Stats.fitDistribution": analysis("fitDistribution", "distributions", "FitDistributionOptions FitFamily DistributionFit Stats.empirical",
    t("Estimate a distribution’s parameters by maximum likelihood and return a ready-to-query law. Keep `family` literal to infer the parameter names.",
      "Оценивает параметры методом максимального правдоподобия и возвращает готовое распределение. Литеральный тип `family` сохраняет имена параметров."), "DistributionFit<F>",
    supports, t("The sample must be nonempty. Zero spread prevents normal, log-normal and shape fits. All-zero waiting times have no finite exponential rate. These cases give `ConstantSample`. Other possible failures include invalid observations, numerical overflow and lack of convergence.",
      "Выборка должна быть непустой. При нулевом разбросе нельзя подобрать нормальное или логнормальное распределение и оценить параметры формы. У одних нулевых времён ожидания нет конечной экспоненциальной интенсивности. В этих случаях возникает `ConstantSample`. Возможны также ошибки наблюдений, переполнение и отсутствие сходимости.")),
  FitFamily: describe("distributions", "Stats.fitDistribution FitDistributionOptions Distribution",
    "Names accepted by the maximum-likelihood estimator. The constructor collection also includes laws without built-in estimators.",
    "Имена семейств для оценки максимальным правдоподобием. Среди конструкторов также есть распределения без встроенной оценки параметров.", { notes: [supports] }),
  FitDistributionOptions: describe("distributions", "Stats.fitDistribution FitFamily SampleOptions",
    "Select `family` first. `NoInfer` keeps the measurement from widening the family. Only `bernoulli` also accepts boolean observations.",
    "Сначала выберите `family`. Благодаря `NoInfer` тип измерения не расширяет тип семейства. Логические значения допустимы только для `bernoulli`.", { notes: [supports] }),
  DistributionFit: describe("distributions", "Stats.fitDistribution FitFamily ContinuousDistribution DiscreteDistribution",
    "A result discriminated by `family`. Narrow it before reading family-specific `parameters` or calling `distribution.pmf` or `distribution.pdf`.",
    "Результат различается по полю `family`. Сузьте тип перед чтением специфичных для семейства `parameters` или вызовом `distribution.pmf` либо `distribution.pdf`.", {
      notes: [t("Compare AIC or BIC on the same observations, measurement scale and likelihood basis. Smaller values favor the corresponding fit under that criterion. Neither verifies the tail assumptions.",
        "Сравнивайте AIC или BIC на одних наблюдениях, в одной шкале и при сопоставимых правдоподобиях. Меньшее значение предпочтительнее по выбранному критерию. Для проверки предположений о хвостах нужен отдельный анализ.")],
    }),
  "Stats.correlation": analysis("correlation", "correlation", "Correlation CorrelationOptions Stats.correlationMatrix",
    t("Estimate the strength of association of `x` and `y` and test against zero. Each row supplies a pair.",
      "Оценивает силу связи `x` и `y` и проверяет гипотезу о нулевой связи. Каждая строка задаёт пару."), "Correlation", corr,
    t("Requires at least three complete pairs and variation on both sides. A constant column gives `ConstantSample`. Use `Stats.correlationMatrix` if a null coefficient is preferable.",
      "Нужно не меньше трёх полных пар и разброс с обеих сторон. Константный столбец даёт `ConstantSample`. Если удобнее получить `null` вместо коэффициента, используйте `Stats.correlationMatrix`.")),
  CorrelationMethod: describe("correlation", "Stats.correlation Stats.correlationMatrix",
    corr.en, corr.ru),
  CorrelationOptions: describe("correlation", "Stats.correlation CorrelationMethod ConfidenceOptions",
    "Choose the coefficient, the direction of the test against zero (default two-sided) and the confidence level (default 0.95).",
    "Выбирает коэффициент, направление проверки против нуля (по умолчанию двустороннее) и доверительный уровень (по умолчанию 0,95).", { notes: [corr] }),
  Correlation: describe("correlation", "Stats.correlation ConfidenceInterval CorrelationMethod",
    "`inference` records the calibration of the p-value. Pearson uses a t test. Spearman uses a t approximation and Kendall a normal approximation.",
    "Поле `inference` указывает способ вычисления p-значения. Для Пирсона применён t-тест, для Спирмена — t-приближение, для Кендалла — нормальное приближение.", {
      notes: [t("Only Pearson with more than three complete pairs provides a Fisher-transformed confidence interval. A one-sided interval extends to −1 or 1. Otherwise `confidenceInterval` is null.",
        "Интервал с преобразованием Фишера доступен только для Пирсона при числе полных пар больше трёх. Односторонний интервал простирается до −1 или 1. В остальных случаях `confidenceInterval` равен `null`.")],
    }),
  "Stats.correlationMatrix": analysis("correlationMatrix", "correlation", "CorrelationMatrixOptions Matrix Stats.correlation Stats.covarianceMatrix",
    t("Compute every pairwise coefficient on one shared sample. Select named measures in `columns`. Literal names become the keys on both axes.",
      "Считает коэффициенты для всех пар на одной общей выборке. Задайте именованные измерения в `columns`. Литеральные имена становятся ключами по обеим осям."), "Matrix<K, number | null>",
    corr, t("Requires two complete rows or more. A constant column has null entries, including its diagonal. For uncertainty on a single pair use `Stats.correlation`.",
      "Нужно не меньше двух полных строк. У константного столбца все элементы равны `null`, включая диагональ. Для оценки неопределённости одной пары используйте `Stats.correlation`.")),
  "Stats.covarianceMatrix": analysis("covarianceMatrix", "correlation", "CovarianceMatrixOptions Matrix Stats.correlationMatrix",
    t("Compute a covariance matrix in the original measurement units. The diagonal contains the variances.",
      "Считает матрицу ковариаций в исходных единицах измерения. По диагонали стоят дисперсии."), "Matrix<K, number>",
    correction, t("Requires strictly more complete rows than `ddof`. Otherwise the analysis fails with `InsufficientData`. Constant columns contribute zero covariance.",
      "Число полных строк должно быть строго больше `ddof`, иначе анализ завершается с `InsufficientData`. Ковариация с постоянным столбцом равна нулю.")),
  MatrixOptions: describe("correlation", "Stats.correlationMatrix Stats.covarianceMatrix NumericColumns WithFields",
    "Return a nonempty record of named numeric expressions from `columns`. The method overloads also accept a dictionary of compatible fields. One missing selected value excludes that row from the whole matrix by default.",
    "Верните из `columns` непустую запись именованных числовых выражений. Перегрузки методов принимают и словарь совместимых полей. По умолчанию пропуск в одном выбранном столбце исключает строку из всей матрицы."),
  CorrelationMatrixOptions: describe("correlation", "Stats.correlationMatrix MatrixOptions CorrelationMethod",
    "Apply a single correlation method to all selected pairs. Each cell reports a coefficient or null.",
    "Применяет один метод расчёта корреляции ко всем выбранным парам. В каждой ячейке коэффициент или `null`.", { notes: [corr] }),
  CovarianceMatrixOptions: describe("correlation", "Stats.covarianceMatrix MatrixOptions",
    "Apply a shared normalization to every covariance and variance in the matrix.",
    "Задаёт общую нормировку для всех ковариаций и дисперсий матрицы.", { notes: [correction] }),
  Matrix: describe("correlation", "Stats.correlationMatrix Stats.covarianceMatrix SampleSize",
    "A square matrix indexed by selected names `K`. Use `columns` for axis order and `values[a][b]` for a cell of type `V`. `n` and `dropped` describe the common sample.",
    "Квадратная матрица с именами `K` по обеим осям. Порядок задаёт `columns`, ячейку типа `V` даёт `values[a][b]`. Поля `n` и `dropped` описывают общую выборку."),
  "Stats.histogram": describe("stats", "HistogramOptions Frame.summarize Stats.describe",
    "Build a group expression for frequency counts. Pass a numeric expression inside `Frame.summarize`. With an optic, pass `field.read($)`.",
    "Строит групповое выражение для подсчёта частот. Внутри `Frame.summarize` передайте числовое выражение. Для оптики используйте `field.read($)`.", {
      notes: [t("For breaks [2, 5] the bins are x < 2, 2 ≤ x < 5 and x ≥ 5. All three options are required. Invalid boundaries give `Frame.InvalidPlan` when the reducer is compiled.",
        "Для границ [2, 5] интервалы таковы — x < 2, 2 ≤ x < 5 и x ≥ 5. Обязательны все три настройки. Неверные границы дают `Frame.InvalidPlan` при подготовке агрегата."),
        t("Use the local executor. A global empty group gives zero counts. Null contributes nothing. Undefined, nonnumeric or nonfinite inputs can raise `Frame.DataViolation`. Normalize optional fields before aggregation.",
          "Используйте локальный исполнитель. В пустой общей группе все счётчики нулевые. Значение `null` пропускается. Для `undefined`, нечисловых или неконечных значений возможна `Frame.DataViolation`. Нормализуйте необязательные поля до агрегации.")],
    }),
  HistogramOptions: describe("stats", "Stats.histogram Frame.summarize",
    "Give at least one finite, strictly increasing break. Bins include their left edge. Both outer tails are retained, so there is one more count than breaks.",
    "Задайте хотя бы одну конечную границу. Границы должны строго возрастать. Интервалы включают левый край. Оба хвоста сохраняются, поэтому счётчиков на один больше, чем границ."),
  "Stats.bootstrapMean": describe("resampling", "BootstrapMeanOptions FrameBootstrapMeanOptions FrameBootstrapMeanResult Stats.describe",
    "Resample whole clusters to estimate a percentile interval for a row-weighted mean. If one device sends ten readings, its ten readings travel together on every draw.",
    "Оценивает процентильный интервал для среднего по строкам, выбирая целые кластеры. Если прибор отправил десять измерений, при каждом его выборе все десять попадают в выборку вместе.", {
      forms: "Stats.bootstrapMean(rows, options)\nStats.bootstrapMean(data, options)\ndata.pipe(Stats.bootstrapMean(options))",
      notes: [resampling, seed,
        t("Frames return `Analysis` with sample counts and standard missing-value controls. For a frame, a valid cluster key can be a string, a finite number, a boolean or a bigint. For arrays use row readers with string or finite numeric keys. The array overload returns an Effect requiring no executor. Both paths need at least one observation. Malformed options yield `InvalidArgument`.",
          "Для фрейма результат имеет тип `Analysis` со счётчиками выборки и обычным управлением пропусками. Для фрейма ключом кластера может быть строка, конечное число, логическое значение или bigint. Для массива используйте функции от строки с ключом типа string или number. Полученный Effect не требует исполнителя. В обоих случаях нужно хотя бы одно наблюдение. Ошибка настроек даёт `InvalidArgument`.")],
    }),
  BootstrapMeanOptions: describe("resampling", "Stats.bootstrapMean FrameBootstrapMeanOptions BootstrapMeanResult",
    "Read a finite value and a string or finite numeric cluster key directly from each array row. Missing or invalid observations fail the calculation.",
    "Считывает из каждой строки массива конечное число и ключ кластера — строку или конечное число. Пропущенное или некорректное наблюдение прерывает расчёт.", { notes: [resampling, seed] }),
  FrameBootstrapMeanOptions: describe("resampling", "Stats.bootstrapMean SampleOptions Category",
    "Select `value` and `clusterBy` as frame expressions or pass field optics to the method. Filtering and missing-row handling precede cluster construction.",
    "Выберите `value` и `clusterBy` выражениями фрейма или передайте методу оптики. Фильтрация и обработка пропусков происходят до формирования кластеров.", { notes: [resampling, seed] }),
  BootstrapMeanResult: describe("resampling", "Stats.bootstrapMean FrameBootstrapMeanResult",
    "The observed row mean and the two percentile bounds of the resampled means. A single observed cluster yields a degenerate interval.",
    "Среднее исходных строк и две процентильные границы средних по повторным выборкам. При единственном наблюдаемом кластере границы интервала совпадут."),
  FrameBootstrapMeanResult: describe("resampling", "Stats.bootstrapMean BootstrapMeanResult SampleSize",
    "The frame result also counts distinct clusters among the `n` complete observations. Report this count alongside the interval. Many rows may come from only a few independent units.",
    "Результат для фрейма также содержит число разных кластеров среди `n` полных наблюдений. Приводите его вместе с интервалом. За множеством строк может стоять всего несколько независимых единиц."),
}

const pairs = "Frame.fromRows([{ x: 1, y: 6 }, { x: 2, y: 4 }, { x: 3, y: 2 }])"
export const summariesPrograms = [
  report("Stats.describe Description DescribeOptions",
    "Frame.fromRows([{ x: 1 }, { x: null }, { x: 5 }])", "{ value: $ => $.x, ...settings }",
    "{ n: result.n, mean: result.mean, variance: result.variance }", { n: 2, mean: 3, variance: 8 },
    { settings: "const settings: DescribeOptions = { ddof: 1 }" }),
  report("Stats.empirical EmpiricalDistribution", "Frame.fromRows([{ x: 2 }, { x: 8 }])", "{ value: $ => $.x }",
    "[result.cdf(2), result.survival(2), await Effect.runPromise(result.quantile(0.5))]", [0.5, 0.5, 2]),
  report("Stats.fitDistribution DistributionFit FitDistributionOptions FitFamily",
    "Frame.fromRows([{ ok: true }, { ok: false }])", "{ family, value: $ => $.ok }",
    "result.parameters", { probability: 0.5 }, {
      settings: 'const family = "bernoulli" satisfies FitFamily',
      options: "FitDistributionOptions<Frame.Row<typeof data>, typeof family>",
      result: "DistributionFit<typeof family>",
    }),
  report("Stats.correlation Correlation CorrelationOptions CorrelationMethod", pairs,
    "{ x: $ => $.x, y: $ => $.y, ...settings }", "[result.method, result.coefficient]", ["spearman", -1], {
      settings: `const method: CorrelationMethod = "spearman"
const settings: CorrelationOptions = { method }`,
    }),
  report("Stats.correlationMatrix Matrix CorrelationMatrixOptions", pairs,
    "{\n  columns: $ => ({ a: $.x, b: $.y }),\n}", "result.values.a.b", -1, {
      options: 'CorrelationMatrixOptions<Frame.Row<typeof data>, "a" | "b">',
      result: 'Matrix<"a" | "b", number | null>',
    }),
  report("Stats.covarianceMatrix CovarianceMatrixOptions NumericColumns", pairs,
    "{ columns, ddof: 1 }", "result.values.a.b", -2, {
      result: "",
      settings: `type Row = Frame.Row<typeof data>
const columns: NumericColumns<Row, "a" | "b"> = $ => ({ a: $.x, b: $.y })`,
      options: 'CovarianceMatrixOptions<Row, "a" | "b">',
    }),
  example("WithFields MatrixOptions Columns", `import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type WithFields, type MatrixOptions, type Columns } from "@foldy/stats"

const Row = Schema.Struct({ width: Schema.Number, height: Schema.Number })
type Row = typeof Row.Type
const columns: Columns<Row, "x" | "y"> = {
  x: Frame.field(Row, "width"), y: Frame.field(Row, "height"),
}
const options: WithFields<MatrixOptions<Row, "x" | "y">> = { columns }
const input = Frame.fromRows([{ width: 2, height: 3 }, { width: 4, height: 9 }])
const read = Stats.covarianceMatrix(input, options).pipe(Effect.provide(Frame.local))
const result = await Effect.runPromise(read)
console.log(JSON.stringify(result.values.x.y))`, 6),
  example("Stats.histogram HistogramOptions", `import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type HistogramOptions } from "@foldy/stats"

const data = Frame.fromRows([{ x: null }, { x: 2 }, { x: 4 }, { x: 5 }])
const bins: HistogramOptions = { breaks: [2, 5], closed: "left", tails: "keep" }
const plan = data.pipe(Frame.summarize($ => ({
  counts: Stats.histogram($.x, bins),
})))
const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))`, [{ counts: [0, 2, 1] }]),
  report("Stats.bootstrapMean FrameBootstrapMeanResult FrameBootstrapMeanOptions Category",
    `Frame.fromRows<{ a: Category, x: number }>([
  { a: true, x: 1 }, { a: true, x: 3 }, { a: false, x: 5 },
])`,
    "{\n  value: $ => $.x, clusterBy: $ => $.a,\n  resamples: 100, random: { seed: 3 },\n}",
    "result", { mean: 3, lower: 2, upper: 5, n: 3, dropped: 0, clusters: 2 },
    { options: "FrameBootstrapMeanOptions<Frame.Row<typeof data>>" }),
  example("BootstrapMeanOptions BootstrapMeanResult", `import { Effect } from "effect"
import { Stats, type BootstrapMeanOptions, type BootstrapMeanResult } from "@foldy/stats"

type Row = { a: number, x: number }
const rows: Row[] = [{ a: 1, x: 1 }, { a: 1, x: 3 }, { a: 2, x: 5 }]
const options: BootstrapMeanOptions<Row> = {
  value: row => row.x, clusterBy: row => row.a,
  resamples: 100, random: { seed: 3 },
}
const result: BootstrapMeanResult =
  await Effect.runPromise(Stats.bootstrapMean(rows, options))
console.log(JSON.stringify(result))`, { mean: 3, lower: 2, upper: 5 }),
]
