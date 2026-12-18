import { t, type Text } from "../ideas.ts"
import type { Contract } from "./contracts.ts"
import { describe } from "./concise.ts"
import { localRows, example, type Program } from "./program.ts"

export const aggregates: Record<string, Contract> = {}
export const aggregatePrograms: Program[] = []

function aggregate(key: string, args: string, expected: unknown, related: string, summary: Text, ...notes: Text[]) {
  const name = "Frame." + key
  const call = name + "(" + args + ")"
  aggregates[name] = describe("aggregation", "Frame.summarize " + related, summary.en, summary.ru,
    { forms: call, notes, resultType: 'Frame.Expr<' + (["count", "countWhere", "nUnique"].includes(key)
      ? "number" : ["min", "max"].includes(key) ? "Exclude<A, undefined> | null" : "number | null") + ', "group">' })
  aggregatePrograms.push(localRows(name, `const data = Frame.fromRows([
  { x: 0, y: 1 }, { x: 4, y: 3 }, { x: null, y: 7 },
])
const plan = data.pipe(Frame.summarize($ => ({
  result: ` + call + `,
})))`, [{ result: expected }]))
}

aggregate("count", "", 3, "Frame.countWhere Frame.nUnique", t(
  "Count every row, including those with no known values. A global count of an empty table is zero.",
  "Считает все строки, включая строки без известных значений. Общий счётчик пустой таблицы равен нулю."),
  t("Count after a join if you want pairs. To count the original keys, use `Frame.nUnique`. A grouped count only includes keys that occur.", "После соединения счётчик покажет число полученных строк. Если нужны исходные ключи, используйте `Frame.nUnique`. При группировке в сводку попадут только встретившиеся ключи."))
aggregate("countWhere", "$.x.gt(0)", 1, "Frame.count Frame.share", t(
  "Count true predicate results in each group. False and missing results contribute zero.",
  "Считает истинные ответы в каждой группе. Ложь и пропуски дают нулевой вклад."),
  t("For the sample size behind a mean, use `Frame.countWhere($.x.isNotNull())`. An empty global summary gives zero. The predicate runs inside the aggregate, so other aggregates in the same summary still see all rows.",
    "Для размера выборки за средним используйте `Frame.countWhere($.x.isNotNull())`. Без группировки пустой вход даёт ноль. Условие действует внутри агрегата, поэтому остальные агрегаты сводки видят все строки."))
aggregate("nUnique", "$.x, { includeNull: true }", 3, "Frame.distinct Frame.count", t(
  "Count distinct scalar values in a group. By default null, undefined and absent fields are skipped.",
  "Считает разные скалярные значения в группе. По умолчанию пропускает `null`, `undefined` и отсутствующие поля."),
  t("Set `includeNull: true` to count all missing values as one category when present. The example would give two with the default. Empty input gives zero. The local executor keeps a set of known values. Objects are invalid (`non-scalar-aggregate-input`).",
    "При `includeNull: true` все встретившиеся пропуски считаются одной категорией. В примере без этой опции получилось бы два. Пустой вход даёт ноль. Локальный исполнитель хранит множество известных значений. Объекты недопустимы (`non-scalar-aggregate-input`)."))
aggregate("share", "$.x.gt(0)", 0.5, "Frame.countWhere Frame.ratio", t(
  "Divide the number of true answers by the number of known answers. The result is a fraction between zero and one.",
  "Делит число истинных ответов на число известных ответов. Возвращает долю от нуля до единицы."),
  t("In the example one of two known answers is true. Dividing by `Frame.count()` would answer a different question, one of three rows. An empty or all-missing group yields null. A predicate such as `expr.isNull` always gives a known answer.",
    "В примере истинен один из двух известных ответов. При делении на `Frame.count()` получится доля от всех строк — одна из трёх. На пустом входе или при одних пропусках результат равен `null`. Условие `expr.isNull` всегда даёт известный ответ."))

const finite = t("Zero participates. Null, undefined and absent fields are skipped. No known observations, including an empty global input, gives null. A nonfinite participating number fails with `Frame.DataViolation` (rule `non-finite-aggregate-input`).",
  "Ноль участвует в расчёте. Пропущенные поля, `null` и `undefined` исключаются. Если известных наблюдений нет, в том числе на пустом входе, результат равен `null`. Неконечное участвующее число даёт `Frame.DataViolation` с правилом `non-finite-aggregate-input`.")
aggregate("sum", "$.x", 4, "Frame.mean Frame.countWhere", t(
  "Add the known numbers in the group. Retain the distinction between no observations and a total of zero.",
  "Складывает известные числа группы. Позволяет отличить отсутствие наблюдений от нулевой суммы."), finite,
  t("The local accumulator sums finite binary64 inputs in integer units before rounding the result. This can differ from repeatedly adding JavaScript numbers.",
    "Локальный накопитель суммирует конечные числа binary64 в целых единицах и затем округляет результат. Он может отличаться от последовательного сложения чисел в JavaScript."))
aggregate("mean", "$.x", 2, "Frame.sum Frame.weightedMean Stats.describe", t(
  "Compute the arithmetic mean. Each known observation has the same weight.",
  "Вычисляет среднее арифметическое. Вес каждого известного наблюдения одинаков."), finite,
  t("In the example the divisor is two, including zero and excluding the missing reading. To combine several group means, weight each by its own number of known observations.",
    "В примере делитель равен двум. Ноль принят, пропуск исключён. Для объединения средних групп взвесьте каждое среднее по числу известных наблюдений в его группе."))
const degrees = t("The default `ddof` is 1. Use 0 for a population. With `n` known observations the divisor is `n - ddof`. If `n ≤ ddof` the result is null. A negative, fractional or unsafe `ddof` gives `Frame.InvalidPlan` even before any row is read.",
  "По умолчанию `ddof` равен 1. Для генеральной совокупности задайте 0. При `n` известных наблюдениях делитель равен `n - ddof`. При `n ≤ ddof` результат равен `null`. Отрицательный, дробный или небезопасный `ddof` даёт `Frame.InvalidPlan` ещё до чтения.")
aggregate("variance", "$.x", 8, "Frame.stdDev Frame.VarianceOptions", t(
  "Measure spread by the sum of squared deviations from the mean divided by the available degrees of freedom. The units are squared.",
  "Измеряет разброс суммой квадратов отклонений от среднего, делённой на число степеней свободы. Единицы измерения возводятся в квадрат."), degrees, finite)
aggregate("stdDev", "$.x, { ddof: 0 }", 2, "Frame.variance Frame.VarianceOptions", t(
  "Return the square root of the variance, in the same units as the input.",
  "Возвращает квадратный корень дисперсии в единицах исходных значений."), degrees, finite)
const pairs = t("Keep only complete pairs. A missing field on either side removes the pair from both means. Empty or all-incomplete input yields null. A nonfinite participating number causes `Frame.DataViolation`. These are aggregate expressions. Use a separate projection to manipulate the result as a row.",
  "Участвуют полные пары. Пропуск с любой стороны исключает пару из обоих средних. Если полных пар нет, результат равен `null`. Неконечное участвующее число вызывает `Frame.DataViolation`. Это групповые выражения. Для работы с результатом как со строкой добавьте проекцию после сводки.")
aggregate("covariance", "$.x, $.y", 4, "Frame.correlation Frame.VarianceOptions Stats.covarianceMatrix", t(
  "Measure joint variation by averaging products of centered observations with the chosen degrees of freedom.",
  "Измеряет совместное изменение по произведениям отклонений от средних с учётом выбранного числа степеней свободы."), pairs, degrees)
aggregate("correlation", "$.x, $.y", 1, "Frame.covariance Stats.correlation", t(
  "Compute Pearson’s correlation coefficient over complete pairs. For a test or a rank correlation use `Stats.correlation`.",
  "Вычисляет коэффициент корреляции Пирсона по полным парам. Для проверки гипотезы или ранговой корреляции есть `Stats.correlation`."), pairs,
  t("Fewer than two pairs or zero spread on either side gives null. Two distinct pairs give an absolute correlation of one by construction. The example demonstrates that edge case.",
    "Меньше двух пар или нулевой разброс с любой стороны дают `null`. Для двух пар с разными значениями по обеим осям модуль корреляции всегда равен единице. Пример показывает этот крайний случай."))

const extrema = t("The result has the ordered value type plus null. Missing values are skipped. Empty or all-missing input gives null. NaN makes the comparison undefined and fails with `Frame.DataViolation` (rule `unordered-aggregate-input`).",
  "Тип результата включает тип сравнимого значения и `null`. Пропуски не участвуют. Пустой вход и одни пропуски дают `null`. Значение `NaN` нарушает порядок и приводит к `Frame.DataViolation` с правилом `unordered-aggregate-input`.")
aggregate("min", "$.x", 0, "Frame.max Frame.quantile", t("Keep the least known value in the group.", "Находит наименьшее известное значение в группе."), extrema)
aggregate("max", "$.x", 4, "Frame.min Frame.window", t("Keep the greatest known value. To repeat it beside each input row, use a whole-partition window.", "Находит наибольшее известное значение. Чтобы повторить его рядом с каждой строкой, примените окно по всему разделу."), extrema)
aggregate("weightedMean", "$.x, { weight: $.y }", 3, "Frame.mean Frame.sum Frame.ratio", t(
  "Compute the sum of value times weight divided by the total participating weight.",
  "Делит сумму произведений значений на веса на суммарный вес участвующих наблюдений."),
  t("Missing pairs and zero weights are ignored. Without a positive weight the result is null. In the example the last weight of seven is excluded too, so the divisor is four. Local execution only.",
    "Неполные пары и нулевые веса пропускаются. Без положительного веса результат равен `null`. В примере вес семь в последней строке тоже исключён, поэтому делитель равен четырём. Доступно локально."),
  t("A negative weight paired with a known value gives `negative-weight`. Other nonfinite participating inputs give `non-finite-aggregate-input`. Both are `Frame.DataViolation` failures.",
    "Отрицательный вес при известном значении даёт `negative-weight`. Остальные неконечные участвующие значения дают `non-finite-aggregate-input`. Обе ошибки имеют тип `Frame.DataViolation`."))

const method = t("Specify `method`. For `\"linear\"`, interpolate at position `p × (n − 1)` in zero-based sorted order. For `\"nearestRank\"`, choose observation `ceil(p × n)` counting from one, with the minimum at zero. For [0, 4], the median is 2 with linear interpolation and 0 with nearest rank.",
  "Задайте `method`. Вариант `\"linear\"` интерполирует по позиции `p × (n − 1)` в отсортированном массиве с нумерацией от нуля. Вариант `\"nearestRank\"` выбирает наблюдение `ceil(p × n)` при нумерации от единицы, а при нуле — минимум. Для [0, 4] линейная интерполяция даёт медиану 2, ближайший ранг — 0.")
const empty = t("The group form defaults to `empty: \"null\"`. A series requires that option explicitly. Missing observations are skipped. An empty sample yields null.",
  "Для группы по умолчанию действует `empty: \"null\"`. Для серии укажите это явно. Пропуски не участвуют. Пустая выборка даёт `null`.")
aggregates["Frame.quantile"] = describe("aggregation", "Frame.QuantileOptions Frame.series Frame.fromValues Stats.empirical",
  "Estimate a quantile within a summary or execute one scalar query on a series. Choose the rank convention explicitly.",
  "Оценивает квантиль в сводке или выполняет отдельный скалярный запрос к серии. Способ выбора ранга задаётся явно.", {
    forms: 'Frame.quantile($.x, p, { method: "linear" })\nFrame.quantile(series, p, options)\nseries.pipe(Frame.quantile(p, options))',
    notes: [method, empty,
      t("The first form builds a group expression. A series gives an Effect requiring `Frame.Executor` plus the source services. Use `Frame.local`. Interior quantiles keep and sort observations. The endpoints need only extrema.",
        "Первая форма строит групповое выражение. Для серии возвращается Effect, которому нужны `Frame.Executor` и сервисы источника. Подходит `Frame.local`. Внутренние квантили требуют хранения и сортировки наблюдений. На границах достаточно экстремумов."),
      t("The probability must be finite in [0, 1], or validation fails with `Frame.InvalidPlan`. NaN observations and interpolation between opposite infinities give `Frame.DataViolation`.",
        "Вероятность должна быть конечной и лежать в [0, 1], иначе проверка даёт `Frame.InvalidPlan`. Наблюдение `NaN` и интерполяция между бесконечностями разных знаков вызывают `Frame.DataViolation`.")],
  })
aggregates["Frame.QuantileOptions"] = describe("aggregation", "Frame.quantile Frame.Series",
  "Make the quantile convention and the outcome for an empty sample visible at the call site.", "Фиксирует способ расчёта квантиля и результат для пустой выборки.", { notes: [method, empty] })
aggregates["Frame.VarianceOptions"] = describe("aggregation", "Frame.variance Frame.stdDev Frame.covariance",
  "Choose the denominator of variance, standard deviation or covariance.", "Задаёт делитель дисперсии, стандартного отклонения и ковариации.", { notes: [degrees] })
aggregates["Frame.fromValues"] = describe("aggregation", "Frame.Series Frame.series Frame.quantile",
  "Wrap an array of scalar observations as a lazy series. For a local quantile supply numbers or null. No decoding takes place.",
  "Создаёт ленивую серию из массива наблюдений. Для локального квантиля подойдут числа или `null`. Декодирования нет.", {
    forms: "Frame.fromValues([2, null, 8])",
    notes: [t("Keep the array immutable. Reading the series needs `Frame.local`. An empty numeric series still returns a nullable quantile.",
      "Считайте массив неизменяемым. Чтение серии требует `Frame.local`. Квантиль пустой числовой серии равен `null`.")],
  })
aggregates["Frame.Series"] = describe("aggregation", "Frame.fromValues Frame.series Frame.quantile",
  "A lazy one-dimensional input. `A` describes each value, `E` and `R` carry the source errors and services. Use a series quantile to obtain a scalar Effect.",
  "Ленивый одномерный вход. `A` описывает отдельное значение, `E` и `R` — ошибки и сервисы источника. Квантиль серии даёт скалярный Effect.")
aggregates["Frame.series"] = describe("aggregation", "Frame.Series Frame.quantile Frame.field",
  "Extract a lazy series from a field optic or row expression. The series carries the frame’s source errors and services.",
  "Строит ленивую серию по оптике поля или выражению строки. Серия сохраняет ошибки и сервисы источника.", {
    forms: "Frame.series(plan, $ => $.x)\nplan.pipe(Frame.series(field))",
    notes: [t("The value type is inferred from the expression. For a numeric series quantile normalize optional values to number or null. Use `Frame.local` for execution. Empty and all-null series give null.",
      "Тип значения выводится по выражению. Для числового квантиля серии приведите необязательные значения к числу или `null`. Для запуска нужен `Frame.local`. Пустая серия и серия из пропусков дают `null`.")],
  })

aggregatePrograms.push(
  example("Frame.quantile Frame.QuantileOptions Frame.fromValues Frame.Series", `import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const data: Frame.Series<number | null> = Frame.fromValues([0, null, 4])
const options = { method: "linear", empty: "null" } satisfies Frame.QuantileOptions
const median = data.pipe(Frame.quantile(0.5, options))
console.log(JSON.stringify(
  await Effect.runPromise(median.pipe(Effect.provide(Frame.local))),
))`, 2),
  example("Frame.series", `import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const data = Frame.fromRows([{ x: 4 }, { x: 0 }])
const median = data.pipe(
  Frame.series($ => $.x),
  Frame.quantile(0.5, { method: "nearestRank", empty: "null" }),
  Effect.provide(Frame.local),
)
console.log(JSON.stringify(await Effect.runPromise(median)))`, 0),
  localRows("Frame.VarianceOptions", `const options: Frame.VarianceOptions = { ddof: 0 }
const plan = Frame.fromRows([{ x: 0 }, { x: 4 }]).pipe(
  Frame.summarize($ => ({ variance: Frame.variance($.x, options) })),
)`, [{ variance: 4 }]),
)
