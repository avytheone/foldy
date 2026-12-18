import { t, type Text } from "../ideas.ts"
import type { Contract } from "./contracts.ts"
import { describe } from "./concise.ts"
import { example, type Program } from "./program.ts"

const validation = t("Run the constructor Effect to validate the parameters and obtain an immutable law. Invalid parameters give `StatsError` with `InvalidArgument`. A defined moment outside the finite Float64 range can give `NumericRange`. No frame or executor is required.",
  "Запустите Effect конструктора, чтобы проверить параметры и получить неизменяемое распределение. Недопустимые параметры дают `StatsError` с причиной `InvalidArgument`. Если существующий момент выходит за конечный диапазон Float64, возможен `NumericRange`. Фрейм и исполнитель не нужны.")
const shape = t("Shape parameters and degrees of freedom must fall in [10⁻⁸, 10⁸].", "Параметры формы и степени свободы должны лежать в [10⁻⁸, 10⁸].")
const probability = t("Use a finite probability between zero and one inclusive. Endpoints can give infinite quantiles. An invalid probability fails with `StatsError` (`InvalidArgument`). An unrepresentable interior result can fail with `NumericRange`.",
  "Используйте конечную вероятность от нуля до единицы включительно. На границах квантиль может быть бесконечным. Неверная вероятность приводит к `StatsError` с причиной `InvalidArgument`. Если внутренний квантиль нельзя представить, возможен `NumericRange`.")
const density = t("A density can exceed one or diverge at the boundary. For a probability over an interval, subtract the CDF at the endpoints. Use differences of survival probabilities in a small right tail.",
  "Плотность может превышать единицу или обращаться в бесконечность на границе. Для вероятности интервала возьмите разность значений функции распределения на концах. В малом правом хвосте используйте разность вероятностей превышения.")
const random = t("Effect supplies a default random generator. Wrap the Effect with `Random.withSeed` for a repeatable sequence under the same runtime. Inverse sampling uses finite precision. Very rare events may never appear in a small run.",
  "Effect предоставляет генератор по умолчанию. Оберните Effect в `Random.withSeed` для воспроизводимой последовательности в той же среде. Метод обратной функции использует конечную точность. Редкие события могут ни разу не появиться в небольшой выборке.")

export const distributions: Record<string, Contract> = {
  Distribution: describe("distributions", "Distribution.normal Distribution.poisson ContinuousDistribution DiscreteDistribution",
    "Construct a probability distribution from known parameters. As a type, `Distribution` is a union distinguished by `kind`.",
    "Строит распределение вероятностей по известным параметрам. Как тип `Distribution` — объединение с признаком `kind`.", {
      notes: [validation, t("Density, mass, CDF and survival are synchronous. Quantiles and random draws are Effects. Fit parameters from data with `Stats.fitDistribution`. For a sample-based CDF without choosing a family use `Stats.empirical`.",
        "Плотность, масса вероятности, функция распределения и вероятность превышения вычисляются синхронно. Квантили и случайные выборки возвращают Effect. Для подбора параметров по данным есть `Stats.fitDistribution`. Для эмпирической функции распределения без выбора семейства используйте `Stats.empirical`.")],
    }),
  ProbabilityDistribution: describe("distributions", "ContinuousDistribution DiscreteDistribution law.quantile law.sample",
    "The common probability API. It includes a name, moments, both tails, inverse queries and random draws. A nonexistent finite mean or variance is represented by null.",
    "Общий интерфейс распределений. Содержит имя, моменты, оба хвоста, обратные функции и случайные выборки. Когда конечного среднего или дисперсии нет, соответствующее поле равно `null`."),
  ContinuousDistribution: describe("distributions", "Distribution.normal law.pdf law.logPdf",
    "A continuous law with `kind: \"continuous\"`. `pdf` and `logPdf` return density and log density at a point.",
    "Непрерывное распределение с `kind: \"continuous\"`. Методы `pdf` и `logPdf` возвращают плотность и её логарифм в точке.", { notes: [density] }),
  DiscreteDistribution: describe("distributions", "Distribution.binomial law.pmf law.logPmf",
    "An integer-valued law with `kind: \"discrete\"`. `pmf(k)` is the probability of exactly `k`. The cumulative probability jumps at supported integers.",
    "Целочисленное распределение с `kind: \"discrete\"`. Метод `pmf(k)` даёт вероятность ровно `k`. Накопленная вероятность меняется скачком в целых точках носителя."),
}
export const distributionPrograms: Program[] = [
  example("ProbabilityDistribution ContinuousDistribution DiscreteDistribution", `import { Effect } from "effect"
import {
  Distribution, type ProbabilityDistribution,
  type ContinuousDistribution, type DiscreteDistribution,
} from "@foldy/stats"

const greaterThanZero = (law: ProbabilityDistribution) => law.survival(0)
const normal: ContinuousDistribution =
  await Effect.runPromise(Distribution.normal())
const coin: DiscreteDistribution =
  await Effect.runPromise(Distribution.bernoulli({ probability: 0.25 }))
console.log(JSON.stringify({
  tails: [normal, coin].map(greaterThanZero),
  density: Number(normal.pdf(0).toFixed(3)), mass: coin.pmf(0),
}))`, { tails: [0.5, 0.25], density: 0.399, mass: 0.75 }),
]

function constructor(key: string, args: string, query: string, expected: unknown, summary: Text, note: Text, bounded = false) {
  const name = "Distribution." + key
  const discrete = ["bernoulli", "binomial", "geometric", "poisson", "negativeBinomial"].includes(key)
  const kind = discrete ? "DiscreteDistribution" : "ContinuousDistribution"
  const call = name + "(" + args + ")"
  distributions[name] = describe("distributions", kind + (discrete ? " law.pmf" : " law.pdf") + " law.cdf law.quantile Stats.fitDistribution",
    summary.en, summary.ru, {
      forms: call, resultType: "Effect.Effect<" + kind + ", StatsError>",
      notes: [note, ...(bounded ? [shape] : []), validation],
    })
  distributionPrograms.push(example(name + (key === "normal" ? " Distribution" : ""), `import { Effect } from "effect"
import { Distribution } from "@foldy/stats"

const law = await Effect.runPromise(` + call + `)
console.log(JSON.stringify(` + query + `))`, expected))
}

constructor("normal", "", "law.cdf(0)", 0.5,
  t("Model symmetric variation around a mean. With no arguments this is the standard normal law.",
    "Моделирует симметричный разброс относительно среднего. Без аргументов получается стандартное нормальное распределение."),
  t("`mean` defaults to 0 and must be finite. `stdDev` defaults to 1 and must be positive and finite. Pass the standard deviation, not its square. Exactly half the probability lies below the mean.",
    "Параметр `mean` по умолчанию равен 0 и должен быть конечным. Стандартное отклонение `stdDev` по умолчанию равно 1 и должно быть положительным и конечным. Передайте именно отклонение. Ниже среднего лежит половина вероятности."))
constructor("logNormal", "", "law.cdf(1)", 0.5,
  t("Model a positive variable whose natural logarithm follows a normal law.", "Моделирует положительную величину с нормально распределённым натуральным логарифмом."),
  t("Set the finite `meanLog` (default 0) and positive finite `stdDevLog` (default 1) on the logarithmic scale. The median in original units is `exp(meanLog)`. The mean is higher, which matters for right-skewed durations.",
    "Задайте конечное `meanLog` (по умолчанию 0) и положительное конечное `stdDevLog` (по умолчанию 1) в логарифмической шкале. Медиана в исходных единицах равна `exp(meanLog)`. Среднее выше, что важно для длительностей с длинным правым хвостом."))
constructor("uniform", "{ min: 2, max: 6 }", "law.pdf(4)", 0.25,
  t("Give equal probability to equal-length intervals inside a finite range.", "Даёт равные вероятности отрезкам одинаковой длины внутри конечного диапазона."),
  t("`min` defaults to 0 and `max` to 1. The width must be finite and positive. The density is the reciprocal of the width inside the range and zero outside.",
    "По умолчанию `min` равен 0, `max` равен 1. Ширина должна быть конечной и положительной. Плотность внутри диапазона равна обратной ширине, снаружи — нулю."))
constructor("exponential", "{ rate: 4 }", "law.mean", 0.25,
  t("Model the waiting time to the next independent event at a constant rate.", "Моделирует ожидание ближайшего события при постоянной интенсивности и независимых поступлениях."),
  t("A positive finite `rate` counts events per time unit. The mean waiting time is `1 / rate`. Four events per hour imply a mean wait of one quarter of an hour.",
    "Положительный конечный `rate` задаёт число событий за единицу времени. Среднее ожидание равно `1 / rate`. При четырёх событиях в час в среднем ждать четверть часа."))
constructor("gamma", "{ shape: 3, rate: 2 }", "law.mean", 1.5,
  t("Model positive measurements such as waiting for several arrivals.", "Моделирует положительные величины, например ожидание нескольких поступлений."),
  t("The required `shape` can be fractional. `rate` must be finite and positive. Mean is `shape / rate`. If a source gives a scale instead, take its reciprocal for the rate.",
    "Обязательный параметр `shape` может быть дробным. Значение `rate` должно быть конечным и положительным. Среднее равно `shape / rate`. Если в источнике задан масштаб, для интенсивности возьмите обратную величину."), true)
constructor("beta", "{ alpha: 2, beta: 3 }", "law.mean", 0.4,
  t("Describe a continuous proportion on [0, 1].", "Описывает непрерывную долю на [0, 1]."),
  t("Both shape parameters are required. The mean is `alpha / (alpha + beta)`. For a discrete count of successes with a fixed probability see `Distribution.binomial`.",
    "Нужны оба параметра формы. Среднее равно `alpha / (alpha + beta)`. Для дискретного числа успехов с заданной вероятностью есть `Distribution.binomial`."), true)
constructor("weibull", "{ shape: 2, scale: 4 }", "Number(law.survival(4).toFixed(4))", 0.3679,
  t("Model a lifetime whose failure rate may increase or decrease with age.", "Моделирует срок службы, когда интенсивность отказов может расти или снижаться с возрастом."),
  t("`shape` below one gives decreasing hazard and above one gives increasing hazard. At one the hazard is constant. `scale` must be positive and finite. At the scale, the survival probability is `exp(-1)` regardless of shape.",
    "При `shape` меньше единицы интенсивность отказов снижается, при значении больше единицы растёт. При единице она постоянна. Параметр `scale` должен быть положительным и конечным. В точке масштаба вероятность превышения равна `exp(-1)` при любой форме."), true)
constructor("studentT", "{ df: 2 }", "[law.mean, law.variance]", [0, null],
  t("Construct a Student t law centered at zero with unit scale. Use it for standardized errors with estimated spread.", "Строит распределение Стьюдента с центром в нуле и единичным масштабом. Применяется для стандартизованных ошибок при оценённом разбросе."),
  t("Specify `df`. The mean is null at one degree of freedom or less. Variance is null at two or fewer and `df / (df - 2)` otherwise. Unit scale does not imply unit variance.",
    "Укажите `df`. При одной степени свободы или меньше среднее равно `null`. При двух или меньше дисперсия равна `null`, выше — `df / (df - 2)`. Единичный масштаб не гарантирует единичную дисперсию."), true)
constructor("chiSquare", "{ df: 3 }", "[law.mean, law.variance]", [3, 6],
  t("Construct the nonnegative chi-square distribution used in count and model diagnostics.", "Строит неотрицательное распределение хи-квадрат для анализа частот и диагностики моделей."),
  t("Specify `df`. The mean equals the degrees of freedom and the variance is twice that value. Use `law.survival` for the probability of exceeding a statistic.",
    "Укажите `df`. Среднее равно числу степеней свободы, дисперсия вдвое больше. Для вероятности превышения статистики используйте `law.survival`."), true)
constructor("f", "{ df1: 2, df2: 6 }", "law.mean", 1.5,
  t("Construct an F law for a ratio of scaled variations, as used in an analysis of variance.", "Строит F-распределение отношения нормированных оценок разброса, применяемое в дисперсионном анализе."),
  t("`df1` belongs to the numerator and `df2` to the denominator. The mean is null when `df2 ≤ 2` and variance is null when `df2 ≤ 4`. Swapping the degrees of freedom changes the tail probability.",
    "Параметр `df1` относится к числителю, `df2` — к знаменателю. При `df2 ≤ 2` среднее равно `null`, при `df2 ≤ 4` дисперсия равна `null`. Перестановка степеней свободы меняет вероятность в хвосте."), true)
constructor("bernoulli", "{ probability: 0.25 }", "law.pmf(1)", 0.25,
  t("Represent one yes-or-no trial with numeric outcomes 0 and 1.", "Описывает одно испытание с числовыми исходами 0 и 1."),
  t("`probability` in [0, 1] is the chance of outcome 1. The endpoints give constant outcomes. For several independent trials use `Distribution.binomial`.",
    "Параметр `probability` на отрезке [0, 1] — вероятность единицы. На границах исход постоянен. Для нескольких независимых испытаний есть `Distribution.binomial`."))
constructor("binomial", "{ trials: 4, probability: 0.5 }", "law.mean", 2,
  t("Count successes in a fixed number of independent trials with the same probability.", "Считает успехи в фиксированном числе независимых испытаний с одинаковой вероятностью."),
  t("Supply integer `trials` in [0, 10⁸] and `probability` in [0, 1]. Zero trials give zero successes with certainty. To test an observed fraction use `Stats.binomialTest`.",
    "Укажите целое `trials` из [0, 10⁸] и `probability` из [0, 1]. При нуле испытаний число успехов всегда ноль. Для проверки наблюдаемой доли есть `Stats.binomialTest`."))
constructor("poisson", "{ rate: 2 }", "Number(law.pmf(0).toFixed(4))", 0.1353,
  t("Count independent arrivals within an interval at constant intensity.", "Моделирует число независимых поступлений за интервал при постоянной интенсивности."),
  t("`rate` in [0, 10⁸] is the expected count in the chosen interval and also its variance. Zero is valid and produces a point mass at zero. Scale the rate if the interval changes.",
    "Параметр `rate` из [0, 10⁸] задаёт ожидаемое число за выбранный интервал и одновременно дисперсию. Ноль допустим и даёт нулевой исход с вероятностью один. При смене интервала пересчитайте параметр."))
constructor("geometric", "{ probability: 0.25 }", "law.mean", 4,
  t("Count trials through the first success. The smallest possible answer is one.", "Считает испытания до первого успеха включительно. Минимальный ответ — один."),
  t("`probability` must be in (0, 1]. Expect `1 / probability` trials. To count failures alone use `Distribution.negativeBinomial` with one required success.",
    "Параметр `probability` лежит в (0, 1]. Среднее число попыток равно `1 / probability`. Для подсчёта только неудач есть `Distribution.negativeBinomial` с одним требуемым успехом."))
constructor("negativeBinomial", "{ successes: 2, probability: 0.5 }", "law.mean", 2,
  t("Count failures before the specified number of successes. The first possible outcome is zero.", "Считает неудачи до заданного числа успехов. Минимальный исход — ноль."),
  t("Use an integer `successes` in [1, 10⁸] and `probability` in (0, 1]. A probability of one makes the failure count zero. Add the required successes to count all trials.",
    "Задайте целое `successes` из [1, 10⁸] и `probability` из (0, 1]. При вероятности один неудач нет. Для числа всех попыток прибавьте требуемое число успехов."))

function query(method: string, receiver: string, call: string, output: unknown, summary: Text, related: string, ...notes: Text[]) {
  const name = "law." + method
  const seeded = ["draw", "sample"].includes(method)
  const effectful = seeded || ["quantile", "inverseSurvival"].includes(method)
  distributions[name] = describe("distributions", related, summary.en, summary.ru, {
    forms: call, notes, resultType: seeded && method === "sample" ? "Effect.Effect<ReadonlyArray<number>, StatsError>"
      : effectful ? "Effect.Effect<number, StatsError>" : "number",
  })
  const value = seeded ? call + '.pipe(Random.withSeed("demo"))' : call
  const program = `import { Effect` + (seeded ? ", Random" : "") + ` } from "effect"
import { Distribution } from "@foldy/stats"

const law = await Effect.runPromise(Distribution.` + receiver + `)
const value = ` + (effectful ? "await Effect.runPromise(" + value + ")" : value) + `
console.log(JSON.stringify(value))`
  distributionPrograms.push(example(name, program, output))
}

query("cdf", "normal()", "law.cdf(0)", 0.5,
  t("Return the probability of a value at or below the threshold. This is a synchronous calculation on an existing law.",
    "Синхронно возвращает вероятность получить значение не выше порога для уже построенного распределения."), "law.survival law.quantile Stats.empirical",
  t("For counts, the boundary is included. Fractional thresholds use the previous integer. Prefer `law.survival` when the question is how often a high threshold is exceeded, to avoid subtracting nearly equal numbers.",
    "У счётного распределения граница включена. Дробный порог округляется вниз. Для вероятности превышения высокого порога используйте `law.survival`, чтобы не вычитать близкие числа."))
query("survival", "bernoulli({ probability: 0.5 })", "law.survival(0)", 0.5,
  t("Return the probability of exceeding the threshold strictly. This computes the upper tail directly.",
    "Возвращает вероятность строго превысить порог. Правый хвост вычисляется напрямую."), "law.cdf law.inverseSurvival",
  t("For an integer-valued variable, the probability of at least five is `law.survival(4)`. Asking at five excludes five itself.",
    "Для целочисленной величины вероятность получить как минимум пять равна `law.survival(4)`. Порог пять исключит саму пятёрку."))
query("pdf", "uniform({ max: 4 })", "law.pdf(2)", 0.25,
  t("Evaluate a continuous density at a point. The result is a number in inverse measurement units.", "Вычисляет плотность непрерывного распределения в точке. Единица измерения результата обратна единице аргумента."), "ContinuousDistribution law.logPdf law.cdf", density)
query("logPdf", "uniform()", "law.logPdf(0.5)", 0,
  t("Return the natural logarithm of the density directly. Zero density gives `-Infinity`.", "Вычисляет натуральный логарифм плотности напрямую. Нулевая плотность даёт `-Infinity`."), "ContinuousDistribution law.pdf law.logPmf", density)
query("pmf", "bernoulli({ probability: 0.25 })", "law.pmf(1)", 0.25,
  t("Return the probability of a discrete outcome exactly equal to the argument. Noninteger outcomes have zero mass.", "Возвращает вероятность конкретного дискретного исхода. Для нецелого аргумента масса равна нулю."), "DiscreteDistribution law.logPmf law.cdf",
  t("Integers outside the support also give zero. NaN propagates. To include every outcome up to this one, call `law.cdf`.",
    "Целые числа за пределами носителя тоже дают ноль. При `NaN` получится `NaN`. Чтобы учесть все исходы до указанного включительно, вызовите `law.cdf`."))
query("logPmf", "poisson({ rate: 3 })", "law.logPmf(0)", -3,
  t("Compute the natural logarithm of a discrete mass. Impossible outcomes give `-Infinity`.", "Вычисляет натуральный логарифм вероятности дискретного исхода. Невозможные исходы дают `-Infinity`."), "DiscreteDistribution law.pmf law.logPdf",
  t("Use this directly when adding log likelihoods. Taking a logarithm after a very small mass rounds to zero can erase a finite answer.",
    "При суммировании логарифмов правдоподобия используйте этот метод напрямую. Если сначала округлить малую вероятность до нуля, конечный логарифм потеряется."))
query("quantile", "uniform({ max: 8 })", "law.quantile(0.75)", 6,
  t("Find a threshold for a lower-tail probability. For integer laws, choose the smallest supported value whose CDF reaches the requested probability.",
    "Находит порог по вероятности левого хвоста. Для целочисленного распределения выбирает наименьшее допустимое значение, на котором накопленная вероятность достигает заданной."), "law.cdf law.inverseSurvival Frame.quantile", probability)
query("inverseSurvival", "uniform({ max: 8 })", "law.inverseSurvival(0.25)", 6,
  t("Compute a threshold from the upper-tail probability. Small upper probabilities can be supplied directly without losing precision in `1 - q`.",
    "Вычисляет порог по вероятности правого хвоста. Малые вероятности можно передавать напрямую без потери точности при вычислении `1 - q`."), "law.survival law.quantile", probability)
query("draw", "poisson({ rate: 2 })", "law.draw", 1,
  t("Run the `draw` Effect to obtain one random value. This member is a property and takes no parentheses.",
    "Запустите Effect из свойства `draw`, чтобы получить одно случайное значение. После имени свойства скобки не нужны."), "law.sample law.quantile", random)
query("sample", "poisson({ rate: 2 })", "law.sample(4)", [1, 2, 0, 0],
  t("Draw a readonly array of observations. The size is a required integer from 0 to 4,294,967,295. Zero produces an empty array.",
    "Создаёт массив случайных наблюдений только для чтения. Размер — обязательное целое от 0 до 4 294 967 295. Ноль даёт пустой массив."), "law.draw law.quantile",
  t("An invalid size gives `InvalidArgument`. Memory grows with the requested size. The allowed upper bound is not a memory budget.",
    "Неверный размер даёт `InvalidArgument`. Память растёт с размером выборки. Допустимая верхняя граница не гарантирует, что массив поместится в память."), random)
