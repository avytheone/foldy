import { note } from "./field.ts"

export const sample = {
  n: note("Number of rows retained for this calculation.",
    "Число строк, вошедших в расчёт."),
  dropped: note("Rows skipped for missing values in the selected columns. Rows removed by earlier query steps never enter this count.",
    "Число строк, исключённых из-за пропусков в выбранных столбцах. Строки, отсеянные раньше в самом запросе, сюда не входят."),
}

const mean = note("Arithmetic mean of the observations in the sample. Each retained row has equal weight.",
  "Среднее арифметическое по исходной выборке. Все оставшиеся строки имеют одинаковый вес.")

export const likelihood = {
  logLikelihood: note("Total log likelihood at the fitted parameters. Compare fits on the same observations, response scale and likelihood basis.",
    "Суммарное логарифмическое правдоподобие при найденных параметрах. Сравнивайте модели на одних наблюдениях, в одной шкале отклика и с сопоставимыми функциями правдоподобия."),
  aic: note("Akaike criterion, `2k − 2 log L` for k parameters. Lower is preferred among comparable fits.",
    "Критерий Акаике, `2k − 2 log L` для k параметров. Среди сопоставимых моделей предпочтительнее меньшее значение."),
  bic: note("Bayesian information criterion, `k log n − 2 log L`. Its penalty per parameter increases with sample size.",
    "Байесовский информационный критерий, `k log n − 2 log L`. С ростом выборки штраф за каждый параметр увеличивается."),
}
const bootstrap = {
  mean,
  lower: note("Lower percentile of the resampled means. Each draw keeps together the rows in a cluster.",
    "Нижний процентиль средних по повторным выборкам. Строки каждого выбранного кластера попадают в выборку вместе."),
  upper: note("Upper percentile of the same means. Keep the seed and row order to reproduce both endpoints.",
    "Верхний процентиль тех же средних. Сохраните начальное значение генератора и порядок строк для воспроизведения обеих границ."),
}
export const pValue = note("Under the null model, probability of an outcome at least as extreme by this test’s rule. Read it alongside the effect size and assumptions.",
  "Вероятность получить столь же или более экстремальный результат по правилу критерия при верной нулевой модели. Сопоставьте её с величиной эффекта и допущениями.")
export const alternative = note("Direction chosen for the test. Decide before seeing the sample which tail or tails count as evidence.",
  "Направление проверки. Заранее решите, какие отклонения будут свидетельствовать против нулевой гипотезы.")
export const statistics = {
  SampleSize: sample,
  Description: {
    ...sample, mean,
    min: note("Smallest retained value.", "Наименьшее из учтённых значений."),
    q1: note("25th percentile. Foldy interpolates at zero-based position `0.25 × (n − 1)` in the sorted sample.",
      "25-й процентиль. Foldy интерполирует значение на позиции `0,25 × (n − 1)` в упорядоченной выборке с нумерацией от нуля."),
    median: note("Middle of the ordered sample. For an even sample size, the average of the two central values.",
      "Середина упорядоченной выборки. При чётном числе наблюдений берётся среднее двух центральных значений."),
    q3: note("75th percentile, interpolated in the same way as `q1`.", "75-й процентиль с той же интерполяцией, что и у `q1`."),
    max: note("Largest retained value. Comparing it with `q3` helps spot a long upper tail.",
      "Максимальное значение. Сравнение с `q3` помогает заметить длинный правый хвост."),
    iqr: note("Interquartile range, `q3 − q1`. Measures the width of the middle half of the sample.",
      "Межквартильный размах, `q3 − q1`. Показывает ширину интервала, занятого центральной половиной выборки."),
    mad: note("Median of the absolute distances to the median. Foldy returns the raw value without the normal-consistency factor.",
      "Медиана абсолютных отклонений от медианы. Множитель для согласования с нормальным распределением не применяется."),
    variance: note("Sum of squared deviations from the mean divided by `n − ddof`. Squared measurement units. `null` if `n ≤ ddof`.",
      "Сумма квадратов отклонений от среднего, делённая на `n − ddof`. Размерность исходной величины в квадрате. При `n ≤ ddof` равна `null`."),
    stdDev: note("Standard deviation of individual observations, in the original units. `null` if `n ≤ ddof`.",
      "Стандартное отклонение отдельных наблюдений в исходных единицах. При `n ≤ ddof` равно `null`."),
    standardError: note("`stdDev / √n` or `null` when the spread is unavailable. This estimates uncertainty in the mean for independent observations. Repeated readings from the same unit can make it too small.",
      "`stdDev / √n` или `null` без оценки разброса. Оценивает неопределённость среднего для независимых наблюдений. При повторных измерениях одного объекта может быть занижена."),
    skewness: note("Adjusted Fisher–Pearson skewness. A positive value suggests a longer right tail. `null` for fewer than three observations or zero spread.",
      "Скорректированный коэффициент асимметрии Фишера — Пирсона. Положительное значение указывает на более длинный правый хвост. При числе наблюдений меньше трёх или нулевом разбросе равен `null`."),
    excessKurtosis: note("Bias-corrected Fisher excess. The normal reference is zero. `null` for fewer than four observations or zero spread.",
      "Эксцесс по Фишеру с поправкой на смещение. Для нормального распределения ориентир равен нулю. При числе наблюдений меньше четырёх или нулевом разбросе равен `null`."),
  },

  BootstrapMeanResult: bootstrap,
  FrameBootstrapMeanResult: {
    ...sample, ...bootstrap,
    clusters: note("Number of different cluster keys retained. This is the default number of cluster draws in a replicate.",
      "Число различных ключей кластеров после отбора. Столько кластеров по умолчанию извлекают с возвращением для каждой повторной выборки."),
  },
  DistributionFit: {
    ...sample, ...likelihood,
    family: note("Chosen distribution family. Narrow on this tag to read family-specific parameters.",
      "Выбранное семейство распределений. Уточните по нему тип параметров."),
    parameters: note("Named fitted quantities. Check the names before passing them on. Gamma uses `rate` and Weibull uses `scale`.",
      "Оценки параметров с именами. При переносе сверьте параметризацию. У гамма-распределения используется `rate`, у распределения Вейбулла — `scale`."),
    distribution: note("A usable law with these parameters, for probabilities, quantiles and draws. Predictions from it treat the parameter estimates as fixed.",
      "Готовое распределение для вероятностей, квантилей и генерации наблюдений. При использовании оценки параметров считаются фиксированными."),
  },
  ConfidenceInterval: {
    level: note("Nominal coverage under the model across repeated samples, for example 0.95. Check whether the target is a parameter or a future observation.",
      "Номинальная доля интервалов, накрывающих цель при повторных выборках в условиях модели, например 0,95. Целью может быть параметр или будущее наблюдение."),
    lower: note("Lower endpoint. `null` means no finite lower limit. A proportion can instead reach the boundary 0.",
      "Нижняя граница. `null` обозначает отсутствие конечной границы. Для доли возможен предел 0."),
    upper: note("Upper endpoint. `null` means no finite upper limit. Check the procedure’s natural parameter range.",
      "Верхняя граница. `null` обозначает отсутствие конечной границы. Учитывайте диапазон допустимых значений параметра."),
  },
  Correlation: {
    ...sample, alternative, pValue,
    coefficient: note("Association from −1 to 1. Its sign gives direction. A zero coefficient can coexist with a strong curved relationship.",
      "Мера связи от −1 до 1. Знак показывает направление. При сильной нелинейной связи коэффициент может оказаться нулевым."),
    method: note("Pearson uses the original values, Spearman uses average ranks, Kendall’s tau-b compares pairs and accounts for ties.",
      "Пирсон использует исходные значения, Спирмен — усреднённые ранги, τ-b Кендалла сравнивает пары с учётом совпадений."),
    inference: note("Reference for the p-value. Spearman uses a t approximation and Kendall a normal approximation.",
      "Способ расчёта p-значения. Для Спирмена применяется приближение распределением Стьюдента, для Кендалла — нормальным."),
    confidenceInterval: note("Fisher z interval for Pearson’s r from four complete pairs onwards. `null` for three pairs or either rank method.",
      "Интервал по z-преобразованию Фишера для коэффициента Пирсона при четырёх и более полных парах. Для трёх пар и для ранговых методов равен `null`."),
  },
  Matrix: {
    ...sample,
    columns: note("Labels in the order used for both axes. The same complete rows contribute to every cell.",
      "Имена в порядке обхода обеих осей. Для всех ячеек используются одни и те же полные строки."),
    values: note("Read a symmetric cell as `values[x][y]` using column names. A correlation can be `null` for a constant column.",
      "Симметричная матрица с доступом по именам столбцов через `values[x][y]`. Для постоянного столбца корреляция может быть равна `null`."),
  },
  Autocorrelation: {
    n: note("Length of the ordered time series.", "Длина упорядоченного ряда."),
    dropped: note("Always zero on success. A missing time or value fails because dropping a period changes the meaning of a lag.",
      "При успехе всегда ноль. Пропущенный ключ или значение приводит к ошибке, поскольку удаление периода изменит смысл лага."),
    step: note("Spacing in time units. Lag k compares observations separated by `k × step`.",
      "Расстояние между соседями в единицах времени. При лаге k сравниваются наблюдения на расстоянии `k × step`."),
    lags: note("One `LagDiagnostic` for each requested positive lag in ascending order. Index zero contains lag one.",
      "По одной записи `LagDiagnostic` для каждого положительного лага в порядке возрастания. По индексу ноль находится лаг один."),
  },
  LagDiagnostic: {
    lag: note("Distance in observation steps, starting at one.", "Расстояние в шагах ряда, начиная с единицы."),
    acf: note("Sum of lagged products of centered observations divided by the full sum of squared deviations.",
      "Сумма произведений центрированных наблюдений со сдвигом, делённая на полную сумму квадратов отклонений."),
    pacf: note("Partial autocorrelation after accounting for the intervening lags, computed by the Levinson–Durbin recursion.",
      "Частная автокорреляция с учётом промежуточных лагов. Вычисляется по рекурсии Левинсона — Дарбина."),
    ljungBox: note("Cumulative Ljung–Box Q for lags 1 through this lag. A large value can reflect an earlier lag.",
      "Накопленная статистика Q Льюнга — Бокса по лагам с первого по текущий. Большое значение может объясняться более ранним лагом."),
    df: note("`lag − modelDf`, degrees of freedom left for the chi-square comparison.",
      "`lag − modelDf`, число степеней свободы для сравнения с распределением χ²."),
    pValue: note("Approximate upper-tail probability for Q. Returns `null` when the degrees of freedom are zero or negative.",
      "Приближённая вероятность в правом хвосте для Q. При нулевом или отрицательном числе степеней свободы равна `null`."),
  },
}
