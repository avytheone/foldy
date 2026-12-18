import { t } from "../ideas.ts"
import { describe } from "./concise.ts"
import { analysis, report } from "./stats-core.ts"
import { example } from "./program.ts"

const direction = t("Set `alternative` to `\"two-sided\"` (default), `\"less\"` or `\"greater\"` before looking at the result. For differences, `greater` refers to `x - y` or the true group minus the false group. Swapping the two variables in a correlation leaves its sign unchanged.",
  "До просмотра результата выберите `alternative` — `\"two-sided\"` по умолчанию, `\"less\"` или `\"greater\"`. Для разностей `greater` относится к `x - y` или к результату вычитания среднего группы false из среднего группы true. При вычислении корреляции перестановка переменных сохраняет знак.")
const mean = t("The finite `nullValue` defaults to 0. `confidence` defaults to 0.95 and lies strictly between 0 and 1. A zero standard error gives `ConstantSample`.",
  "Конечное значение `nullValue` по умолчанию равно нулю. Уровень `confidence` по умолчанию 0,95 и лежит строго между 0 и 1. Нулевая стандартная ошибка даёт `ConstantSample`.")
const variance = t("Use `variance: \"welch\"` (default) to allow different variances. `\"pooled\"` assumes equal variances and uses n₁ + n₂ − 2 degrees of freedom. Both need at least two observations per group.",
  "Вариант `variance: \"welch\"` по умолчанию допускает разные дисперсии. Вариант `\"pooled\"` предполагает равные дисперсии и использует n₁ + n₂ − 2 степени свободы. Для обоих нужно хотя бы два наблюдения в каждой группе.")
const countTail = t("For a two-sided test Foldy sums outcomes no more probable under the null than the observed one. With discrete outcomes this can differ from doubling the smaller tail.",
  "При двусторонней проверке Foldy складывает вероятности исходов, которые при нулевой гипотезе не более вероятны, чем наблюдаемый. Для дискретных исходов результат может отличаться от удвоенной вероятности меньшего хвоста.")
const limits = t("`\"auto\"` chooses exact enumeration through 40 complete rows for Mann–Whitney and 50 nonzero differences for Wilcoxon. Beyond those limits it uses a tie-adjusted normal approximation. Forcing `\"exact\"` above the limit gives `InvalidArgument`.",
  "Режим `\"auto\"` выбирает точный перебор до 40 полных строк для Манна — Уитни и до 50 ненулевых разностей для Уилкоксона включительно. Дальше применяется нормальное приближение с поправкой на совпадения. Принудительный `\"exact\"` сверх лимита даёт `InvalidArgument`.")
const continuity = t("`continuity` affects the normal approximation only. It defaults to true for Mann–Whitney and false for Wilcoxon. Exact two-sided p-values double the smaller inclusive tail, capped at 1.",
  "Параметр `continuity` влияет только на нормальное приближение. По умолчанию он включён для Манна — Уитни и выключен для Уилкоксона. При точной двусторонней проверке меньший хвост с включённой границей удваивают и ограничивают результат единицей.")
const cells = t("The default `maxCells` is 1,000,000. It must be a positive safe integer. Check the product of category counts before allocation. Yates’s continuity correction (`correction: true`) is available only for 2 × 2 tables and defaults to off. Violations yield `InvalidArgument`.",
  "Предел `maxCells` — положительное безопасное целое, по умолчанию 1 000 000. До выделения памяти проверяется произведение чисел категорий. Поправка Йейтса на непрерывность (`correction: true`) доступна лишь для таблиц 2 × 2 и по умолчанию выключена. Нарушения дают `InvalidArgument`.")

export const tests = {
  Alternative: describe("mean-tests", "TestOptions Stats.tTest Stats.fisherExact", direction.en, direction.ru),
  TestOptions: describe("mean-tests", "Alternative ConfidenceOptions Stats.fisherExact",
    "Common direction setting for tests. The meaning of the direction depends on the statistic and on the order of the input roles.",
    "Общая настройка направления проверки. Его смысл зависит от статистики и порядка переданных ролей.", { notes: [direction] }),
  ConfidenceOptions: describe("mean-tests", "Alternative ConfidenceInterval Stats.tTest",
    "Pick a confidence level strictly between 0 and 1, default 0.95. Two-sided intervals split the remaining probability equally between the tails. A one-sided interval puts it all in one tail.",
    "Выберите доверительный уровень строго между 0 и 1, по умолчанию 0,95. Двусторонний интервал делит оставшуюся вероятность поровну между хвостами. Односторонний оставляет её в одном хвосте.", { notes: [direction] }),
  ConfidenceInterval: describe("mean-tests", "ConfidenceOptions TTestResult BinomialTestResult Stats.estimate Estimate",
    "Limits at the stated coverage level. Usually the target is a parameter. With `Stats.estimate` and `interval: \"prediction\"` the target is one future observation. A null endpoint is unbounded. For parameters with a bounded domain, a one-sided result can end at the domain boundary.",
    "Границы интервала при заданном уровне покрытия. Обычно интервал строят для параметра. В `Stats.estimate` с `interval: \"prediction\"` целью служит одно будущее наблюдение. Значение `null` обозначает неограниченный конец. Если область значений ограничена, односторонний интервал может доходить до её края.", {
      notes: [t("For a fixed parameter, the level describes how often the procedure aims to cover it across repeated samples under its assumptions. The level does not assign a probability to this particular interval.",
        "Для фиксированного параметра уровень описывает ожидаемую частоту покрытия при многократном повторении выборки и выполнении предпосылок. Уровень не задаёт вероятность для одного полученного интервала.")],
    }),
  TestResult: describe("mean-tests", "SampleSize TTestResult Stats.adjustPValues",
    "Each test defines its own `statistic`. The p-value measures how extreme the result is under the null model and the chosen alternative. It gives no probability that the null is true. Read it alongside the effect and sample size.",
    "Каждый тест определяет свою величину `statistic`. P-значение показывает, насколько экстремален результат при нулевой модели и выбранной альтернативе. Из него нельзя узнать вероятность истинности нулевой гипотезы. Учитывайте также размер эффекта и выборки."),
  "Stats.tTest": analysis("tTest", "mean-tests", "TTestOptions TTestResult Stats.pairedTTest Stats.independentTTest",
    t("Compare the mean of one numeric `value` with a specified baseline. Use at least two independent complete observations. The estimate is the observed mean.",
      "Сравнивает среднее одного числового `value` с заданным ориентиром. Нужно минимум два независимых полных наблюдения. Оценка равна наблюдаемому среднему."), "TTestResult", mean, direction),
  "Stats.pairedTTest": analysis("pairedTTest", "mean-tests", "TTestOptions TTestResult Stats.wilcoxon Stats.independentTTest Selection.withOptics",
    t("Test the mean within-row difference `x - y`. Put both measurements for the same unit on a single row. Two complete pairs are the minimum.",
      "Проверяет среднее разностей `x - y` внутри строки. Поместите оба измерения одного объекта в одну строку. Нужны хотя бы две полные пары."), "TTestResult",
    t("A missing measurement removes its pair under the default policy. Constant differences give zero standard error even if the two individual columns vary.",
      "По умолчанию пропуск измерения исключает пару целиком. Постоянные разности дают нулевую стандартную ошибку, даже если оба столбца меняются."), mean, direction),
  "Stats.independentTTest": analysis("independentTTest", "mean-tests", "IndependentTTestOptions IndependentTTestResult Stats.pairedTTest Stats.mannWhitney",
    t("Compare means of two independent groups. `group` must be boolean. The estimate is the mean of `value` for true minus the mean for false.",
      "Сравнивает средние двух независимых групп. Поле `group` логическое. Из среднего `value` в группе true вычитается среднее в группе false."),
    "IndependentTTestResult", variance, mean, direction),
  TTestOptions: describe("mean-tests", "Stats.tTest Stats.pairedTTest ConfidenceOptions",
    "The reference is a mean in a one-sample test and a mean difference for paired or independent tests. Use the same units as the measurement.",
    "Ориентир задаёт среднее для одновыборочного теста и разность средних для парного или независимого сравнения. Используйте единицы исходного измерения.", { notes: [mean, direction] }),
  TTestResult: describe("mean-tests", "Stats.tTest Stats.pairedTTest ConfidenceInterval TestResult",
    "`statistic` divides `estimate - nullValue` by `standardError`. The interval is centered on the estimate for a two-sided test. `df` is the number of degrees of freedom used for the tail calculation.",
    "Поле `statistic` хранит отношение `estimate - nullValue` к `standardError`. Двусторонний интервал строится вокруг оценки. Поле `df` задаёт число степеней свободы для расчёта хвостов.", {
      notes: [t("`cohensD` uses the same difference from the null divided by the sample standard deviation, the standard deviation of paired differences or the pooled standard deviation for independent groups, even with Welch inference.",
        "В `cohensD` то же отклонение от нулевой гипотезы делится на выборочное стандартное отклонение, отклонение парных разностей или объединённое отклонение независимых групп, в том числе при проверке Уэлча.")],
    }),
  IndependentTTestOptions: describe("mean-tests", "Stats.independentTTest TTestOptions", variance.en, variance.ru, { notes: [mean] }),
  IndependentTTestResult: describe("mean-tests", "Stats.independentTTest TTestResult",
    "Check `nTrue` and `nFalse` after exclusions. The sign of `estimate` follows `meanTrue - meanFalse`. With Welch’s method the degrees of freedom can be fractional.",
    "Проверьте `nTrue` и `nFalse` после исключений. Знак `estimate` соответствует `meanTrue - meanFalse`. В методе Уэлча число степеней свободы может быть дробным."),
  "Stats.binomialTest": analysis("binomialTest", "proportions", "BinomialTestOptions BinomialTestResult Stats.fisherExact",
    t("Test a success probability against a fixed `probability`. Supply a boolean `success` for each independent trial. One complete trial suffices.",
      "Проверяет долю успехов относительно фиксированной `probability`. Для каждого независимого испытания задайте логическое поле `success`. Достаточно одного полного испытания."), "BinomialTestResult", countTail, direction),
  BinomialTestOptions: describe("proportions", "Stats.binomialTest ConfidenceOptions",
    "`probability` is required and includes 0 and 1. The confidence level excludes both endpoints and defaults to 0.95. Invalid settings yield `InvalidArgument`.",
    "Параметр `probability` обязателен и допускает 0 и 1. Доверительный уровень исключает обе границы и по умолчанию равен 0,95. Недопустимые параметры дают `InvalidArgument`."),
  BinomialTestResult: describe("proportions", "Stats.binomialTest ConfidenceInterval",
    "`probability` records the null. `statistic` and `proportion` both equal successes divided by the number of complete trials. The exact Clopper–Pearson interval stays within [0, 1].",
    "Поле `probability` хранит значение нулевой гипотезы. В `statistic` и `proportion` записано число успехов, делённое на число полных испытаний. Точный интервал Клоппера — Пирсона остаётся в пределах [0, 1]."),
  "Stats.fisherExact": analysis("fisherExact", "proportions", "FisherExactResult TestOptions Stats.chiSquareTest",
    t("Test association in a 2 × 2 table with fixed margins. Supply two boolean expressions, `group` and `success`. Both groups and both outcomes must occur.",
      "Проверяет связь в таблице 2 × 2 при фиксированных итогах. Задайте два логических выражения, `group` и `success`. Нужны обе группы и оба исхода."), "FisherExactResult",
    t("For `\"greater\"` the alternative favors higher odds of success in the true group. Empty individual cells are valid. A zero row or column total gives `InsufficientData`.",
      "При `\"greater\"` альтернатива предполагает более высокие шансы успеха в группе true. Отдельные нулевые ячейки допустимы. Нулевая сумма строки или столбца даёт `InsufficientData`."), countTail),
  FisherExactResult: describe("proportions", "Stats.fisherExact TestResult",
    "`observed` uses true then false on both axes, groups by rows and outcomes by columns. For [[a, b], [c, d]] the sample odds ratio and statistic are ad / bc. Infinity is possible, and JSON stringification turns it into null.",
    "В `observed` по строкам идут группы, по столбцам — исходы, везде сначала true, затем false. Для [[a, b], [c, d]] выборочное отношение шансов и статистика равны ad / bc. Возможна бесконечность, которая при сериализации в JSON станет `null`."),
  "Stats.chiSquareTest": analysis("chiSquareTest", "proportions", "ChiSquareOptions ChiSquareResult Stats.fisherExact",
    t("Test independence of two categorical measurements `row` and `column` with Pearson’s chi-square statistic. Each must have at least two observed categories.",
      "Проверяет независимость категориальных измерений `row` и `column` по критерию χ² Пирсона. Для каждого нужно хотя бы две наблюдаемые категории."), "ChiSquareResult", cells,
    t("Inspect `minExpected`. Small expected counts can undermine the asymptotic reference. For sparse boolean data consider `Stats.fisherExact`.",
      "Изучите `minExpected`. При малых ожидаемых частотах асимптотическое приближение может быть неточным. Для редких логических исходов рассмотрите `Stats.fisherExact`.")),
  ChiSquareOptions: describe("proportions", "Stats.chiSquareTest ChiSquareResult", cells.en, cells.ru),
  ChiSquareResult: describe("proportions", "Stats.chiSquareTest ChiSquareOptions",
    "Use `rows` and `columns` to label the observed and expected counts. An expected count equals row total times column total divided by n. Cramér’s V always uses the uncorrected statistic.",
    "Для подписей наблюдаемых и ожидаемых частот используйте `rows` и `columns`. Ожидаемая частота равна произведению итогов строки и столбца, делённому на n. Коэффициент V Крамера всегда использует статистику без поправки."),
  "Stats.mannWhitney": analysis("mannWhitney", "groups-and-ranks", "RankTestOptions MannWhitneyResult Stats.independentTTest Stats.wilcoxon",
    t("Compare two independent samples by ranking `value` across both groups. The boolean `group` must contain both true and false.",
      "Сравнивает независимые выборки по рангам `value` в объединённом наборе. В логическом поле `group` нужны и true, и false."), "MannWhitneyResult",
    t("A greater alternative favors higher values in the true group. Differences in shape or spread matter too. Interpret a location shift only with comparable shapes. Zero rank variance prevents asymptotic inference.",
      "Альтернатива `\"greater\"` предполагает более высокие значения в группе true. Влияют и различия формы или разброса. Для интерпретации как сдвига нужны сопоставимые формы распределений. При нулевой дисперсии рангов асимптотическая проверка невозможна."), limits, continuity),
  "Stats.wilcoxon": analysis("wilcoxon", "groups-and-ranks", "RankTestOptions WilcoxonResult Stats.pairedTTest Stats.mannWhitney",
    t("Test signed ranks of paired differences `x - y`. Rank the absolute nonzero differences and compare the rank sums by sign.",
      "Проверяет знаковые ранги парных разностей `x - y`. Ранжирует модули ненулевых разностей и сравнивает суммы рангов по знаку."), "WilcoxonResult",
    t("Pairs with equal values count toward `n` and `zeros` but do not enter the ranking. At least one nonzero difference is required. A location interpretation assumes symmetric differences.",
      "Пары с одинаковыми значениями входят в `n` и `zeros`, но не участвуют в ранжировании. Нужна хотя бы одна ненулевая разность. Интерпретация как сдвига предполагает симметрию разностей."), limits, continuity),
  RankTestOptions: describe("groups-and-ranks", "Stats.mannWhitney Stats.wilcoxon RankMethod", direction.en, direction.ru, { notes: [limits, continuity] }),
  RankMethod: describe("groups-and-ranks", "Stats.mannWhitney Stats.wilcoxon RankTestOptions", limits.en, limits.ru, { notes: [continuity] }),
  MannWhitneyResult: describe("groups-and-ranks", "Stats.mannWhitney RankMethod TestResult",
    "The statistic is U for the true group. `superiority` divides U by `nTrue * nFalse`. It estimates the probability of a higher value in a random true–false pair, counting ties at half weight.",
    "Статистика U относится к группе true. Показатель `superiority` равен U, делённому на `nTrue * nFalse`. Это оценка вероятности большего значения в группе true для случайной пары из двух групп, с половинным весом совпадений."),
  WilcoxonResult: describe("groups-and-ranks", "Stats.wilcoxon RankMethod TestResult",
    "`positive` and `negative` are rank sums. A two-sided test reports their minimum as `statistic`. A one-sided test reports the positive sum. Check `n - zeros` for the number ranked.",
    "В `positive` и `negative` записаны суммы рангов. Двусторонний тест возвращает в `statistic` их минимум, односторонний — сумму положительных рангов. Число ранжированных пар равно `n - zeros`."),
  "Stats.anova": analysis("anova", "groups-and-ranks", "AnovaResult Stats.kruskalWallis Stats.independentTTest",
    t("Compare mean `value` across levels of a categorical `group` with a one-way F test. Use independent observations with comparable within-group variances.",
      "Сравнивает средние `value` по категориям `group` однофакторным F-тестом. Нужны независимые наблюдения с сопоставимыми дисперсиями внутри групп."), "AnovaResult",
    t("Requires at least two groups and more complete observations than groups. No within-group variation yields `ConstantSample`. A low p-value alone cannot identify which groups differ.",
      "Нужно хотя бы две группы и больше полных наблюдений, чем групп. При отсутствии внутригруппового разброса возникает `ConstantSample`. По одному малому p-значению нельзя определить, какие группы различаются.")),
  AnovaResult: describe("groups-and-ranks", "Stats.anova TestResult",
    "Read `groups` for means and sizes. The F statistic divides the between-group mean square by the within-group mean square. `etaSquared` is the between-group share of the total sum of squares.",
    "В `groups` находятся средние и размеры групп. F-статистика равна отношению межгруппового среднего квадрата к внутригрупповому. Поле `etaSquared` показывает долю межгрупповой суммы квадратов в общей."),
  "Stats.kruskalWallis": analysis("kruskalWallis", "groups-and-ranks", "KruskalWallisResult Stats.anova Stats.mannWhitney",
    t("Compare independent groups by their pooled ranks. Supply a numeric `value` and at least two observed `group` labels.",
      "Сравнивает независимые группы по рангам в общей выборке. Задайте числовое `value` и хотя бы две наблюдаемые метки `group`."), "KruskalWallisResult",
    t("The statistic adjusts for ties. If every value is equal the test fails with `ConstantSample`. Its chi-square approximation can be poor for small groups.",
      "Статистика учитывает совпадения. Если все значения одинаковы, тест завершается с `ConstantSample`. Для малых групп приближение распределением χ² может быть неточным.")),
  KruskalWallisResult: describe("groups-and-ranks", "Stats.kruskalWallis TestResult",
    "The H statistic and its upper-tail probability with `df` equal to the number of observed groups minus one. Follow up with planned comparisons to locate a difference.",
    "Статистика H и вероятность её правого хвоста. Поле `df` равно числу наблюдаемых групп минус единица. Для локализации различия нужны заранее выбранные сравнения."),
  "Stats.jarqueBera": analysis("jarqueBera", "diagnostics", "JarqueBeraResult Stats.describe Stats.kolmogorovSmirnov",
    t("Check whether skewness and excess kurtosis of `value` depart from their normal reference values. Use four or more complete observations with nonzero spread.",
      "Проверяет отклонение асимметрии и эксцесса `value` от ориентиров нормального распределения. Нужны хотя бы четыре полных наблюдения с ненулевым разбросом."), "JarqueBeraResult",
    t("A constant sample yields `ConstantSample`. The p-value uses a large-sample approximation. Inspect a plot too, since different shapes can have similar moments.",
      "Константная выборка даёт `ConstantSample`. P-значение получено асимптотически. Посмотрите и на график, разные формы распределений могут давать похожие моменты.")),
  JarqueBeraResult: describe("diagnostics", "Stats.jarqueBera Stats.describe",
    "The statistic is n/6 times skewness squared plus one quarter of squared excess kurtosis inside the same factor. These are unadjusted moments, so the numbers can differ from `Stats.describe`.",
    "Статистика равна `n / 6 * (skewness² + excessKurtosis² / 4)`. Моменты вычислены без поправки, поэтому могут отличаться от значений `Stats.describe`."),
  "Stats.kolmogorovSmirnov": analysis("kolmogorovSmirnov", "diagnostics", "KolmogorovSmirnovOptions KolmogorovSmirnovResult Stats.empirical",
    t("Compare the empirical CDF of `value` to a specified continuous `distribution`. The two-sided statistic is their largest vertical separation.",
      "Сравнивает эмпирическую функцию распределения `value` с заданным непрерывным `distribution`. Двусторонняя статистика равна наибольшему расстоянию между ними по вертикали."), "KolmogorovSmirnovResult",
    t("Needs at least one observation. The p-value is asymptotic and assumes a fixed reference. Fitting the reference on these same rows or observing ties invalidates the usual calibration.",
      "Нужно хотя бы одно наблюдение. Асимптотическое p-значение предполагает заранее фиксированное распределение. При оценке его параметров на тех же строках или совпадениях значений обычная калибровка нарушается.")),
  KolmogorovSmirnovOptions: describe("diagnostics", "Stats.kolmogorovSmirnov ContinuousDistribution Distribution.normal",
    "Pass a constructed continuous law, such as the result obtained by yielding `Distribution.normal()`. A discrete law yields `InvalidArgument`.",
    "Передайте готовое непрерывное распределение, например результат `yield* Distribution.normal()`. Дискретное распределение даёт `InvalidArgument`."),
  KolmogorovSmirnovResult: describe("diagnostics", "Stats.kolmogorovSmirnov TestResult",
    "`location` is an observation at the maximum discrepancy. A positive sign puts the empirical CDF above the reference there, a negative one below just before the jump. `ties` flags repeated values.",
    "В `location` находится наблюдение с максимальным расхождением. Плюс означает, что эмпирическая функция выше эталона в этой точке, минус — ниже непосредственно перед скачком. Флаг `ties` указывает на повторы."),
  "Stats.autocorrelation": describe("diagnostics", "AutocorrelationOptions Autocorrelation LagDiagnostic Forecast.series Analysis StatsError",
    "Sort numeric time keys and compute autocorrelation, partial autocorrelation and a cumulative Ljung–Box diagnostic for each lag.",
    "Сортирует числовые ключи времени и считает автокорреляцию, частную автокорреляцию и накопленную статистику Льюнга — Бокса для каждого лага.", {
      forms: "Stats.autocorrelation(data, options)\ndata.pipe(Stats.autocorrelation(options))",
      resultType: "Analysis<Autocorrelation, E, R>",
      notes: [t("Collects `time` and `value` in memory via the frame executor. Both columns must be complete and finite. Duplicate times, gaps and missing values cause `InvalidObservation`. Dropping periods would change the meaning of a lag.",
        "Собирает `time` и `value` в памяти через исполнитель фрейма. В обоих столбцах нужны полные конечные значения. Дубликаты времени, разрывы и пропуски дают `InvalidObservation`. Удаление периодов изменило бы смысл лага."),
        t("Use a positive integer `lags` below the sample size. `step` defaults to 1, `modelDf` to 0. A short series gives `InsufficientData`, constant values give `ConstantSample` and an unstable partial-correlation recursion can give `NumericRange`.",
          "Задайте положительное целое `lags` меньше размера выборки. По умолчанию `step` равен 1, `modelDf` равен 0. Короткий ряд даёт `InsufficientData`, константный — `ConstantSample`. При неустойчивом расчёте частной корреляции возможна ошибка `NumericRange`.")],
    }),
  AutocorrelationOptions: describe("diagnostics", "Stats.autocorrelation LagDiagnostic",
    "`lags` is the last lag to report. Use a finite positive `step` (default 1). Subtract a nonnegative integer `modelDf` (default 0) for fitted degrees of freedom. Only `missing: \"fail\"` is supported.",
    "Поле `lags` задаёт последний лаг отчёта. Шаг `step` положителен и конечен, по умолчанию 1. Для учёта параметров модели вычитается целое неотрицательное `modelDf`, по умолчанию 0. Допускается только `missing: \"fail\"`."),
  Autocorrelation: describe("diagnostics", "Stats.autocorrelation LagDiagnostic",
    "The first item of `lags` describes lag 1, or one `step` in the original time units. Lag zero is omitted. A successful calculation has no dropped observations.",
    "Первый элемент `lags` описывает лаг 1, то есть один `step` в единицах исходного времени. Нулевой лаг опущен. При успешном расчёте исключённых наблюдений нет."),
  LagDiagnostic: describe("diagnostics", "Stats.autocorrelation AutocorrelationOptions",
    "`acf` uses a common denominator for all lags. `pacf` accounts for intervening lags via the Yule–Walker equations. `ljungBox` accumulates evidence through the current lag. Its p-value is null when `lag - modelDf` is nonpositive.",
    "У `acf` общий знаменатель для всех лагов. Поле `pacf` учитывает промежуточные лаги через уравнения Юла — Уокера. Статистика `ljungBox` охватывает все лаги до текущего включительно. При `lag - modelDf` не больше нуля её p-значение равно `null`."),
  "Stats.adjustPValues": describe("groups-and-ranks", "AdjustmentOptions TestResult StatsError",
    "Adjust a family of p-values for multiple comparisons, preserving the original order and input array. Include every planned test, even those with a large p-value.",
    "Корректирует семейство p-значений для множественных сравнений, сохраняя порядок и исходный массив. Включите все запланированные проверки, даже с большими p-значениями.", {
      forms: "Stats.adjustPValues(values, options)\npipe(values, Stats.adjustPValues(options))",
      notes: [t("Returns an Effect with no service requirements. An empty array yields an empty array. A missing or unknown method and values outside [0, 1], including NaN, yield `InvalidArgument`.",
        "Возвращает Effect без требований к сервисам. Пустой массив даёт пустой массив. Отсутствующий или неизвестный метод и значения вне [0, 1], включая NaN, дают `InvalidArgument`.")],
    }),
  AdjustmentOptions: describe("groups-and-ranks", "Stats.adjustPValues TestResult",
    "Choose a required `method`. Bonferroni and Holm control the probability of at least one false rejection. Benjamini–Hochberg targets the expected fraction among rejections under independence or suitable positive dependence. Benjamini–Yekutieli allows arbitrary dependence.",
    "Выберите обязательный `method`. Методы Бонферрони и Холма контролируют вероятность хотя бы одного ложного отклонения гипотезы. Метод Бенджамини — Хохберга контролирует ожидаемую долю таких ошибок среди отклонений при независимости или подходящей положительной зависимости. Метод Бенджамини — Йекутиели допускает произвольную зависимость."),
}
const independent = `Frame.fromRows([
  { flag: true, x: 4 }, { flag: true, x: 6 },
  { flag: false, x: 1 }, { flag: false, x: 3 },
])`
const split = "{ value: $ => $.x, group: $ => $.flag }"
const paired = "Frame.fromRows([{ x: 4, y: 1 }, { x: 5, y: 4 }, { x: 2, y: 2 }])"
const pair = "{ x: $ => $.x, y: $ => $.y }"
const trials = `Frame.fromRows([
  { a: true, b: true }, { a: true, b: true }, { a: true, b: false },
  { a: false, b: true }, { a: false, b: false }, { a: false, b: false },
])`

export const testsPrograms = [
  report("Stats.tTest TTestResult TTestOptions",
    "Frame.fromRows([{ x: 1 }, { x: 2 }, { x: 3 }])", "{ value: $ => $.x, ...settings }",
    "[result.estimate, result.pValue, result.confidenceInterval.upper]", [2, 0.5, null],
    { settings: 'const settings: TTestOptions = { nullValue: 2, alternative: "greater" }' }),
  example("Stats.pairedTTest", `import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Selection } from "@foldy/frame/selection"
import { Stats } from "@foldy/stats"

const Pair = Schema.Struct({
  after: Schema.Number, before: Schema.NullOr(Schema.Number),
}).pipe(Selection.withOptics)
const data = Frame.fromRows([
  { after: 4, before: 1 }, { after: 5, before: 4 },
  { after: 2, before: 2 }, { after: 3, before: null },
], { schema: Pair })
const read = data.pipe(
  Stats.pairedTTest({ x: Pair.optic("after"), y: Pair.optic("before") }),
  Effect.provide(Frame.local),
)
const { n, dropped, estimate, pValue } = await Effect.runPromise(read)
console.log(JSON.stringify({ n, dropped, estimate: estimate.toFixed(3), p: pValue.toFixed(3) }))`,
    { n: 3, dropped: 1, estimate: "1.333", p: "0.270" }),
  report("Stats.independentTTest IndependentTTestResult IndependentTTestOptions", independent,
    "{ value: $ => $.x, group: $ => $.flag, ...settings }",
    "[result.method, result.estimate]", ["welch", 3], {
      settings: 'const settings: IndependentTTestOptions = { variance: "welch" }',
    }),
  report("Stats.binomialTest BinomialTestResult BinomialTestOptions", trials,
    "{ success: $ => $.b, ...settings }", "[result.successes, result.proportion]", [3, 0.5],
    { settings: "const settings: BinomialTestOptions = { probability: 0.5 }" }),
  report("Stats.chiSquareTest ChiSquareResult ChiSquareOptions", trials,
    "{ row: $ => $.a, column: $ => $.b, ...settings }", "[result.df, result.minExpected]", [1, 1.5],
    { settings: "const settings: ChiSquareOptions = { maxCells: 4 }" }),
  report("Stats.fisherExact FisherExactResult TestOptions", trials,
    "{ group: $ => $.a, success: $ => $.b, ...settings }",
    "[result.observed, result.oddsRatio]", [[[2, 1], [1, 2]], 4],
    { settings: 'const settings: TestOptions = { alternative: "greater" }' }),
  report("Stats.mannWhitney MannWhitneyResult RankTestOptions RankMethod", independent,
    "{ value: $ => $.x, group: $ => $.flag, ...settings }",
    "[result.method, result.superiority]", ["exact", 1], {
      settings: `const method: RankMethod = "auto"
const settings: RankTestOptions = { method }`,
    }),
  report("Stats.wilcoxon WilcoxonResult", paired, pair,
    "[result.method, result.zeros, result.statistic]", ["exact", 1, 0]),
  report("Stats.anova AnovaResult", independent, split, "[result.dfBetween, result.dfWithin]", [1, 2]),
  report("Stats.kruskalWallis KruskalWallisResult", independent, split,
    "[result.df, Number(result.statistic.toFixed(2))]", [1, 2.4]),
  report("Stats.jarqueBera JarqueBeraResult", independent, "{ value: $ => $.x }",
    "[result.n, Number(result.skewness.toFixed(2))]", [4, 0]),
  example("Stats.kolmogorovSmirnov KolmogorovSmirnovOptions KolmogorovSmirnovResult", `import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import {
  Distribution, Stats, type KolmogorovSmirnovOptions, type KolmogorovSmirnovResult,
} from "@foldy/stats"

const data = Frame.fromRows([{ x: -1 }, { x: 0 }, { x: 1 }])
const read = Effect.gen(function* () {
  const law: KolmogorovSmirnovOptions = { distribution: yield* Distribution.normal() }
  return yield* Stats.kolmogorovSmirnov(data, { value: $ => $.x, ...law })
})
const result: KolmogorovSmirnovResult =
  await Effect.runPromise(read.pipe(Effect.provide(Frame.local)))
console.log(JSON.stringify([result.method, result.ties]))`, ["asymptotic", false]),
  report("Stats.autocorrelation Autocorrelation AutocorrelationOptions LagDiagnostic",
    "Frame.fromRows([{ t: 1, y: 1 }, { t: 3, y: 3 }, { t: 2, y: 2 }])",
    "{ time: $ => $.t, value: $ => $.y, ...settings }",
    "result.lags.map((d: LagDiagnostic) => [d.lag, d.acf, d.pValue])", [[1, 0, null]],
    { settings: "const settings: AutocorrelationOptions = { lags: 1, modelDf: 1 }" }),
  example("Stats.adjustPValues AdjustmentOptions", `import { Effect } from "effect"
import { Stats, type AdjustmentOptions } from "@foldy/stats"

const adjust: AdjustmentOptions = { method: "holm" }
const read = Stats.adjustPValues([0.3, 0.01, 0.02], adjust)
console.log(JSON.stringify(await Effect.runPromise(read)))`, [0.3, 0.03, 0.04]),
  example("ConfidenceInterval ConfidenceOptions Alternative TestResult", `import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import {
  Stats, type ConfidenceInterval, type ConfidenceOptions,
  type Alternative, type TestResult,
} from "@foldy/stats"

const data = Frame.fromRows([{ x: 1 }, { x: 2 }, { x: 3 }])
function analyze(alternative: Alternative) {
  const options: ConfidenceOptions = { confidence: 0.95, alternative }
  return Stats.tTest(data, { value: $ => $.x, nullValue: 2, ...options })
}

const read = analyze("greater").pipe(Effect.provide(Frame.local))
const result = await Effect.runPromise(read)
const bounds: ConfidenceInterval = result.confidenceInterval
const test: TestResult = result
console.log(JSON.stringify({
  n: test.n, p: test.pValue, level: bounds.level, upper: bounds.upper,
}))`, { n: 3, p: 0.5, level: 0.95, upper: null }),
]
