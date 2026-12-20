import { t, type Text } from "../ideas.ts"

// An omitted key can mean a literal, a computed setting or no bound. Only
// literal defaults go into defaultValue. The text explains conditional ones.
export interface Setting { text: Text; defaultValue?: unknown }
const field = (en: string, ru: string, defaultValue?: unknown): Setting => ({
  text: t(en, ru), ...(defaultValue === undefined ? {} : { defaultValue }),
})
const limit = field(
  "Nonnegative safe integer. Without a cap, collection can consume all available memory. One extra row gives `Frame.OutputLimitExceeded` and no partial result.",
  "Неотрицательное безопасное целое. Без лимита сбор может занять всю доступную память. Лишняя строка даёт `Frame.OutputLimitExceeded` без частичного результата.")
const ddof = field(
  "Subtract this nonnegative safe integer from the observation count in the denominator. Use 0 for the observed population.",
  "Неотрицательное безопасное целое, которое вычитается из числа наблюдений в знаменателе. Для всей наблюдаемой совокупности укажите 0.", 1)
const delimiter = field("One printable ASCII character other than a double quote, or a tab.",
  "Один печатный символ ASCII, кроме двойной кавычки, или табуляция.", ",")
const bytes = field("Positive safe integer limiting one record in bytes. An oversized record gives `RecordError.size`.",
  "Положительное безопасное целое. Лимит относится к одной записи в байтах. Превышение даёт `RecordError.size`.", 1_048_576)
const mode = field("A file path in create mode is protected against replacement. Set `replace` explicitly to overwrite it. Omit for a byte sink.",
  "Режим создания защищает уже существующий файл. Для перезаписи укажите `replace` явно. Для приёмника байтов опустите настройку.", "create")
const sample = {
  missing: field("By default, drop whole rows with `null` or `undefined` in any selected field before validating the remaining cells. With `fail`, missing values are errors. A retained `NaN` or infinity gives `InvalidObservation`.",
    "По умолчанию до проверки остальных полей исключаются строки с `null` или `undefined` в выбранных столбцах. В режиме `fail` пропуск даёт ошибку. В оставшихся строках `NaN` и бесконечность дают `InvalidObservation`.", "drop"),
  maxRows: field("Nonnegative safe integer limiting input rows before dropping missing observations. Omit for no cap. Exceeding it fails with `Frame.OutputLimitExceeded`.",
    "Неотрицательное безопасное целое. Ограничивает число входных строк до удаления пропусков. Без параметра лимита нет. Превышение даёт `Frame.OutputLimitExceeded`."),
}
const bootstrap = {
  sampling: field("Sample whole clusters with replacement. Keep first-appearance order and per-row weights. The draw count defaults to the number of clusters. Use a positive safe integer. Its product with the largest cluster size must also be a safe integer.",
    "Выбираются целые кластеры с возвращением. Порядок задаётся первым появлением, вес получает каждая строка. Число извлечений по умолчанию равно числу кластеров. Оно и его произведение на размер крупнейшего кластера должны быть положительными безопасными целыми."),
  resamples: field("Number of bootstrap replications from 1 to 4,294,967,295.",
    "Число повторных выборок от 1 до 4 294 967 295.", 5000),
  random: field("A nonzero unsigned 32-bit seed controls the local xorshift32 generator. Preserve row order to reproduce a run.",
    "Ненулевое беззнаковое 32-битное начальное значение для локального генератора xorshift32. Для повторения сохраните порядок строк.", { seed: 1 }),
  interval: field("Percentile interval with linear interpolation. Confidence lies strictly between 0 and 1.",
    "Процентильный интервал с линейной интерполяцией. Уровень доверия строго между 0 и 1.", { confidence: 0.95 }),
}
const alternative = field("Choose `less` or `greater` for a prespecified directional test. Choose the direction before reading the outcomes.",
  "Варианты `less` и `greater` задают одностороннюю проверку. Выберите направление до просмотра результатов.", "two-sided")
const confidence = field("Confidence level strictly between 0 and 1.",
  "Уровень доверия строго между 0 и 1.", 0.95)
const estimated = field("Omit to inherit the fit’s confidence level. An override must lie strictly between 0 and 1.",
  "По умолчанию берётся уровень доверия из обученной модели. Новое значение должно лежать строго между 0 и 1.")
const nullValue = field("Hypothesized value in the units of the estimate.",
  "Проверяемое гипотетическое значение в единицах оценки.", 0)
const method = field("Pearson for linear association, Spearman for average ranks or Kendall’s tau-b for ordered pairs.",
  "Пирсон для линейной связи, Спирмен для средних рангов или τ-b Кендалла для сопоставления пар.", "pearson")
const matrix = {
  ...sample,
  columns: field("Select the numeric variables by name. All cells use the same complete rows.",
    "Выберите и назовите числовые переменные. Все ячейки используют один и тот же набор полных строк."),
}
const design = {
  ...sample,
  predictors: field("Give each numeric predictor a name. Reuse the same names at prediction time.",
    "Задайте имя каждому числовому предиктору. Сохраняйте эти имена при расчёте прогнозов."),
  intercept: field("Set `false` to fix the intercept at zero. With all predictors at zero, OLS then predicts 0, logistic regression predicts a probability of 0.5 and Poisson regression predicts a count equal to the exposure (1 if omitted).",
    "При `false` свободный член равен нулю. Тогда при нулевых признаках МНК предсказывает 0, логистическая регрессия — вероятность 0,5, пуассоновская — число, равное экспозиции (без неё 1).", true),
  confidence,
}
const ols = {
  ...design,
  response: field("The numeric outcome measured for each training row.", "Числовой отклик для каждой строки обучения."),
  covariance: field("Use `HC3` for a heteroskedasticity-consistent covariance estimate. This changes standard errors, leaving fitted coefficients intact.",
    "Вариант `HC3` учитывает неодинаковую дисперсию ошибок. Он меняет стандартные ошибки и сохраняет сами оценки коэффициентов.", "classical"),
}
const time = field("Finite numeric key. After sorting, keys must be unique and equally spaced.",
  "Конечный числовой ключ. После сортировки ключи должны быть уникальны и отстоять друг от друга на одинаковый шаг.")
const series = {
  requires: field("Describe decoded input columns. Validate external rows at the source.",
    "Опишите декодированные столбцы. Проверьте внешние данные на входе."),
  time,
  value: field("Finite numeric observation at this key. Resolve missing periods before fitting.",
    "Конечное числовое наблюдение для этого ключа. Разберитесь с пропущенными периодами до обучения."),
  step: field("Positive finite distance between adjacent keys, in the same units as `time`.",
    "Конечное положительное расстояние между соседними ключами в тех же единицах, что и `time`.", 1),
  maxRows: limit,
}
const predict = {
  horizon: field("Number of future observations, an integer from 1 to 4,294,967,295. On a weekly grid 7 means seven weeks.",
    "Число будущих наблюдений, целое от 1 до 4 294 967 295. На недельной сетке горизонт 7 охватывает семь недель."),
  confidence: field("Central prediction interval level, strictly between 0 and 1.",
    "Уровень центрального прогнозного интервала, строго между 0 и 1.", 0.95),
}
const alpha = field("Level weight in [0, 1]. Omit to estimate it from one-step errors.",
  "Вес уровня от 0 до 1. Если опустить, он подбирается по ошибкам на один шаг.")
const holt = {
  alpha,
  beta: field("Trend weight β* in [0, 1]. The update adds `alpha * beta * error` to the damped slope. Omit for automatic selection.",
    "Вес тренда β* от 0 до 1. К наклону после затухания прибавляется `alpha * beta * error`. При отсутствии подбирается автоматически."),
  damping: field("Trend multiplier in (0, 1]. Values below one gradually reduce the effect of trend.",
    "Множитель тренда в интервале (0, 1]. Значения меньше единицы постепенно ослабляют вклад тренда.", 1),
}
const period = field("Observations per complete seasonal cycle. An integer from 2 to 4,294,967,295.",
  "Число наблюдений в полном сезонном цикле. Целое от 2 до 4 294 967 295.")

const options = {
  "Quality.Rules": {
    minRows: field("Nonnegative safe integer. Omit to skip this check. Use 1 to reject an empty batch.",
      "Неотрицательное целое в безопасном диапазоне. Опустите для отключения проверки. Укажите 1, чтобы запретить пустой вход."),
    columns: field("Use only measured column names. Omit to skip column checks.",
      "Используйте только имена измеренных столбцов. Опустите для отключения проверок столбцов."),
  },
  "Quality.ColumnRules": {
    required: field("Require a known value in every row.", "Требовать известное значение в каждой строке.", false),
    unique: field("Reject repeats among known values. Missing cells do not participate.",
      "Отклонять повторы среди известных значений. Пропуски не участвуют.", false),
    maxMissingRate: field("Inclusive upper bound in [0, 1]. With zero rows the status is `no-data`. Omit to skip.",
      "Верхняя граница от 0 до 1 включительно. При нуле строк статус `no-data`. Опустите для отключения проверки."),
  },
  "Time.ParseOptions": {
    onInvalid: field("Fail with a data violation on malformed text, including an empty string. Choose `null` to keep the row with a missing result. A missing input always yields null.",
      "При испорченном тексте, включая пустую строку, разбор завершается ошибкой данных. Выберите `null`, чтобы сохранить строку с пропущенным результатом. Пропущенный вход всегда даёт null.", "fail"),
  },
  "Time.LocalDateOptions": {
    timeZone: field("Required named zone such as `UTC` or `Europe/Moscow`. An unknown name makes the plan invalid.",
      "Обязательное имя зоны, например `UTC` или `Europe/Moscow`. При неизвестном имени план недопустим."),
  },
  "Frame.CollectOptions": { maxRows: limit },
  "Frame.PreviewOptions": {
    rows: field("Maximum prefix length, a nonnegative safe integer. Shorter inputs are returned in full.",
      "Максимальное число начальных строк. Укажите неотрицательное безопасное целое. Короткий результат вернётся целиком."),
  },
  "Frame.QuantileOptions": {
    method: field("`nearestRank` selects an observed value. `linear` interpolates between adjacent ranks.",
      "`nearestRank` выбирает наблюдавшееся значение. `linear` интерполирует между соседними рангами."),
    empty: field("Only `null` is supported. It is the group default. Specify it explicitly on a series.",
      "Поддерживается только `null`. Это значение по умолчанию для групп. При работе с серией укажите его явно."),
  },
  "Frame.VarianceOptions": { ddof },
  CsvOptions: {
    schema: field("Decode named cells from strings. Define what an empty string means.",
      "Декодирует именованные текстовые ячейки. Задайте правило для пустой строки."),
    header: field("The first logical record must contain unique, nonempty names. Only true is supported.",
      "Первая логическая запись должна содержать уникальные непустые имена. Поддерживается только true.", true),
    delimiter, maxRecordBytes: bytes,
  },
  JsonlOptions: {
    schema: field("Decode each line’s parsed JSON object.", "Декодирует объект JSON после разбора каждой строки."),
    missingField: field("The only supported policy. Express optional properties in the schema. Absent keys are never filled with null automatically.",
      "Единственная поддерживаемая политика. Необязательные свойства укажите в схеме. Автоматического заполнения отсутствующих ключей значением null нет.", "reject"),
    maxRecordBytes: bytes,
  },
  CsvDestinationOptions: {
    schema: field("Encode every cell as a well-formed string.", "Превращает каждую ячейку в корректную строку текста."),
    columns: field("List every encoded key exactly once in output order. The list also supplies the header for an empty result.",
      "Перечислите все имена после кодирования ровно по одному разу, в порядке вывода. При пустом результате список задаёт заголовок."),
    delimiter, mode,
  },
  JsonlDestinationOptions: {
    schema: field("Encode each row as a JSON-compatible object. Convert bigint explicitly.",
      "Кодирует строку как объект, совместимый с JSON. Преобразуйте bigint явно."),
    mode,
  },
  SampleOptions: sample,
  TestOptions: { alternative },
  ConfidenceOptions: { confidence, alternative },
  DescribeOptions: {
    ddof: field("Use a nonnegative safe integer. If `0 < n <= ddof` the mean is still available but variance, standard deviation and standard error are `null`.",
      "Укажите неотрицательное безопасное целое. При `0 < n <= ddof` среднее доступно, а дисперсия, стандартное отклонение и стандартная ошибка равны `null`.", 1),
  },
  FitDistributionOptions: {
    ...sample,
    family: field("Select a distribution and its allowed observations. A literal family name determines the parameter type.",
      "Выбирает семейство распределения и область допустимых наблюдений. Литеральное имя задаёт тип параметров."),
    value: field("Select one measurement. Only the Bernoulli family also accepts booleans.",
      "Выберите одно измерение. Только для распределения Бернулли допустим и логический тип."),
  },
  BootstrapMeanOptions: {
    value: field("Read a finite value from each row.", "Возвращает конечное число для каждой строки."),
    clusterBy: field("Rows with this key are drawn together. Use a unique key per row for independent draws.",
      "Строки с общим ключом попадают в выборку вместе. Для независимого отбора нужен свой ключ у каждой строки."),
    ...bootstrap,
  },
  FrameBootstrapMeanOptions: {
    value: field("Select the numeric expression whose mean is estimated.", "Выберите числовое выражение, для которого оценивается среднее."),
    clusterBy: field("Select the sampling unit’s key. For repeated measurements of a person, use the person’s identifier.",
      "Выберите ключ единицы отбора. Для повторных измерений одного человека подойдёт его идентификатор."),
    ...bootstrap, ...sample,
  },
  HistogramOptions: {
    breaks: field("At least one finite boundary, in strictly increasing order.", "Одна или несколько конечных границ в строго возрастающем порядке."),
    closed: field("`left` places a value equal to a boundary in the bin starting there.",
      "При `left` значение на границе попадает в интервал, который с неё начинается."),
    tails: field("`keep` retains both outer bins. There is one more bin than boundary.",
      "Режим `keep` сохраняет оба крайних интервала. Интервалов на один больше, чем границ."),
  },
  CorrelationOptions: {
    method,
    confidence: field("Level strictly between 0 and 1. Only Pearson with four or more complete pairs returns a Fisher interval. Otherwise `confidenceInterval` is `null`.",
      "Уровень строго между 0 и 1. Интервал по преобразованию Фишера доступен только для коэффициента Пирсона при четырёх и более полных парах. В остальных случаях `confidenceInterval` равен `null`.", 0.95),
    alternative: field("Use `greater` for positive association and `less` for negative association. Exchanging x and y preserves the direction.",
      "Для положительной связи выберите `greater`, для отрицательной — `less`. Перестановка x и y сохраняет направление.", "two-sided"),
  },
  CorrelationMatrixOptions: { method, ...matrix },
  CovarianceMatrixOptions: {
    ddof: field("Divide by `n - ddof`. Use a nonnegative safe integer. Fewer than `ddof + 1` complete rows gives `InsufficientData`.",
      "Знаменатель равен `n - ddof`. Укажите неотрицательное безопасное целое. Если полных строк меньше `ddof + 1`, возникает `InsufficientData`.", 1),
    ...matrix,
  },
  MatrixOptions: matrix,
  TTestOptions: {
    nullValue, confidence,
    alternative: field("Compare the mean to `nullValue`. For paired readings the differences are `x - y`. Choose `greater` for a larger mean or `less` for a smaller one.",
      "Сравнивается среднее с `nullValue`. Для парных измерений берутся разности `x - y`. Выберите `greater` для большего среднего или `less` для меньшего.", "two-sided"),
  },
  IndependentTTestOptions: {
    variance: field("Welch allows different variances. Pool only if a shared population variance is credible.",
      "Критерий Уэлча допускает разные дисперсии. Объединяйте оценки при обоснованном предположении об общей дисперсии.", "welch"),
    nullValue, confidence,
    alternative: field("Compare the mean of the true group minus that of the false group to `nullValue`. Choose `greater` for a larger difference or `less` for a smaller one.",
      "Из среднего группы true вычитается среднее группы false. Выберите `greater` для разности больше `nullValue` или `less` для меньшей разности.", "two-sided"),
  },
  BinomialTestOptions: {
    probability: field("Hypothesized probability of success between 0 and 1 inclusive.",
      "Вероятность успеха по проверяемой гипотезе от 0 до 1 включительно."),
    confidence, alternative,
  },
  ChiSquareOptions: {
    correction: field("Yates’ continuity correction is available only for 2 × 2 tables.",
      "Поправка Йейтса на непрерывность доступна только для таблицы 2 × 2.", false),
    maxCells: field("Positive safe integer. Reject a larger table before allocating the cells.",
      "Положительное безопасное целое. Размер таблицы проверяется до выделения памяти под ячейки.", 1_000_000),
  },
  RankTestOptions: {
    method: field("Automatic selection uses exact enumeration through 40 observations for Mann–Whitney or 50 nonzero differences for Wilcoxon. Larger samples use the normal approximation.",
      "Автоматический режим выбирает точный расчёт до 40 наблюдений у Манна–Уитни или до 50 ненулевых разностей у Вилкоксона. Дальше применяется нормальное приближение.", "auto"),
    continuity: field("For the normal approximation the default is true for Mann–Whitney and false for Wilcoxon. Exact tests always omit this correction.",
      "Для нормального приближения по умолчанию включена у Манна–Уитни и выключена у Вилкоксона. При точном расчёте поправка не применяется."),
    alternative: field("For Mann–Whitney, `greater` favors higher ranks in the true group. For Wilcoxon it favors positive differences `x - y`. Use `less` for the reverse direction.",
      "У Манна — Уитни `greater` соответствует более высоким рангам в группе true. У Уилкоксона эта альтернатива соответствует положительным разностям `x - y`. Для обратного направления укажите `less`.", "two-sided"),
  },
  AdjustmentOptions: {
    method: field("Choose how to control errors across the family of hypotheses. Bonferroni and Holm control the chance of any false rejection. The two Benjamini methods target false discovery rate.",
      "Определяет контроль ошибок в семействе гипотез. Бонферрони и Холм контролируют вероятность хотя бы одного ложного отклонения. Методы Бенджамини контролируют ожидаемую долю ложных открытий."),
  },
  KolmogorovSmirnovOptions: {
    distribution: field("Specify a continuous reference distribution in advance. Estimating it on the tested observations invalidates the usual calibration.",
      "Задайте непрерывное распределение заранее. Оценивание параметров по проверяемой выборке нарушает обычную калибровку критерия."),
  },
  AutocorrelationOptions: {
    lags: field("Largest lag to report. Use a positive safe integer smaller than the observation count.",
      "Наибольший лаг в отчёте. Положительное безопасное целое меньше числа наблюдений."),
    modelDf: field("Nonnegative safe integer. Each Ljung–Box test uses `lag - modelDf` degrees of freedom. If the result is zero or negative, `pValue` is `null`.",
      "Неотрицательное безопасное целое. На каждом лаге в критерии Льюнга — Бокса остаётся `lag - modelDf` степеней свободы. При нуле или отрицательном результате `pValue` равен `null`.", 0),
    step: field("Positive finite spacing between adjacent numeric time keys.",
      "Конечное положительное расстояние между соседними числовыми ключами времени.", 1),
    missing: field("Only `fail` is supported. Removing a missing observation would change the lag.",
      "Поддерживается только `fail`. Если исключить пропуск, расстояние между измерениями изменится.", "fail"),
  },
  ModelOptions: design,
  OlsOptions: ols,
  InfluenceOptions: {
    key: field("Select a unique observation key so each diagnostic can be matched to the original row.",
      "Выберите уникальный ключ наблюдения, чтобы связать диагностику с исходной строкой."),
    ...ols,
  },
  GlmOptions: {
    ...design,
    family: field("Use `binomial` for a binary outcome or `poisson` for counts.",
      "Для двоичного отклика подходит `binomial`, для счётчиков — `poisson`."),
    response: field("Select 0/1 or a boolean for a binary outcome. A count must be a nonnegative safe integer.",
      "Для двоичного отклика выберите 0/1 или логическое значение. Для счётчика нужно неотрицательное безопасное целое."),
    exposure: field("Poisson only. Positive amount of time or population at risk. The log exposure enters the linear predictor with coefficient 1.",
      "Только для Пуассона. Положительное время наблюдения или размер группы. Логарифм экспозиции входит в линейный предиктор с коэффициентом 1."),
    maxIterations: field("Maximum fitting iterations, a positive safe integer. Failure to converge gives `NoConvergence`.",
      "Предел числа итераций обучения, положительное безопасное целое. Если сходимость не достигнута, возникает `NoConvergence`.", 100),
    tolerance: field("Convergence threshold strictly between 0 and 1.",
      "Порог сходимости строго между 0 и 1.", 1e-10),
  },
  EstimateOptions: {
    predictors: field("Supply one finite value for each named predictor in the fit.",
      "Задайте по одному конечному значению на каждый именованный предиктор модели."),
    exposure: field("For a Poisson fit, use a positive exposure in training units. Omission requests a single unit.",
      "Для модели Пуассона передайте положительную экспозицию в единицах обучения. При отсутствии берётся одна единица."),
    confidence: estimated,
    interval: field("Estimate the mean response. Select `prediction` for an individual future observation under classical OLS.",
      "Оценивает средний отклик. Для отдельного будущего наблюдения при классическом МНК выберите `prediction`.", "mean"),
  },
  ContrastOptions: {
    weights: field("Multiply the named coefficients by these weights and add the products. An omitted term gets zero weight.",
      "Коэффициенты модели умножаются на соответствующие веса и складываются. Для пропущенного члена вес равен нулю."),
    intercept: field("Weight on the fitted constant term.", "Вес свободного члена модели.", 0),
    nullValue, confidence: estimated, alternative,
  },
  PcaOptions: {
    columns: field("Select named finite numeric features for all training rows.", "Выберите именованные конечные числовые признаки для всех строк обучения."),
    rowOrder: field("Use a nonempty list of keys that uniquely orders training rows.",
      "Непустой список ключей, однозначно задающий порядок обучающих строк."),
    scale: field("Center and scale each feature before decomposition.",
      "Центрирует и масштабирует каждый признак до разложения.", { method: "z-score", ddof: 1 }),
    axes: field("Give each requested component a distinct output name in order of decreasing variance.",
      "Задайте разные имена компонентам в порядке убывания дисперсии."),
    orient: field("In feature order, make the first loading with absolute value strictly above `tolerance` positive. Use a threshold in [0, 1). No qualifying loading gives `InvalidArgument`.",
      "В порядке признаков выбирается первая нагрузка с модулем строго больше `tolerance`. Знак оси делает её положительной. Порог лежит в [0, 1). Если подходящей нагрузки нет, возникает `InvalidArgument`.", { rule: "first-significant-loading", tolerance: 1e-8 }),
    onConstant: field("A constant feature cannot be standardized. The only supported policy rejects it.",
      "Постоянный признак нельзя стандартизировать. Единственная поддерживаемая политика отклоняет его.", "reject"),
    maxRows: limit,
  },
  SeriesOptions: series,
  SeriesInput: series,
  PredictOptions: predict,
  BacktestOptions: {
    initial: field("Rows before the first held-out observation, from the model minimum through 4,294,967,295. With `initial: 4`, training ends at row 4 and evaluation starts at row 5. Leave a full horizon for testing.",
      "Число наблюдений до первой проверяемой строки, от минимума модели до 4 294 967 295. При `initial: 4` обучение заканчивается на строке 4, проверка начинается со строки 5. Для неё нужен полный горизонт."),
    stride: field("Move the origin by 1 to 4,294,967,295 observations. Smaller than `horizon` means overlapping test periods.",
      "Сдвиг точки прогноза на число наблюдений от 1 до 4 294 967 295. При значении меньше `horizon` проверочные периоды пересекаются.", 1),
    window: field("Omit for growing history. Otherwise pass only the last few training rows, at least the model minimum and at most `initial`. The separate `window` in `Forecast.MovingAverage` sets how many values the model averages.",
      "Без параметра история растёт. Иначе на обучение передаются последние строки в количестве от минимума модели до `initial`. Одноимённый параметр в `Forecast.MovingAverage` задаёт число значений для расчёта среднего."),
    scalePeriod: field("Lag for the MASE denominator, from 1 to 4,294,967,295. If a training window has no pair that far apart or all paired differences are zero, the combined MASE is `null`.",
      "Лаг эталонного прогноза в знаменателе MASE, от 1 до 4 294 967 295. Если в одном из обучающих окон нет пар на таком расстоянии или все разности в нём нулевые, общая MASE равна `null`.", 1),
    maxPredictions: field("Cap on `folds * horizon`, from 1 to 4,294,967,295. Exceeding it gives `InvalidArgument`.",
      "Предел для `folds * horizon`, от 1 до 4 294 967 295. Превышение даёт `InvalidArgument`.", 4_294_967_295),
    ...predict,
  },
  SesOptions: { alpha },
  HoltOptions: holt,
  SeasonalOptions: { period },
  HoltWintersOptions: {
    ...holt, period,
    gamma: field("Seasonal weight. Choose a value from 0 to `1 - alpha` or omit it for automatic selection.",
      "Сезонный вес. Задайте число от 0 до `1 - alpha` или оставьте автоматический подбор."),
  },
  ArimaOptions: {
    order: field("Use integer orders [p, d, q]. The autoregressive and moving-average orders are nonnegative with `p + q <= 12`. Difference zero, one or two times.",
      "Целые порядки [p, d, q]. Порядки авторегрессии и скользящего среднего неотрицательны, `p + q <= 12`. Разности берутся ноль, один или два раза."),
    constant: field("Defaults to true at d = 0. At d = 1 opt in for drift. At d = 2 a constant is invalid.",
      "При d = 0 включена по умолчанию. При d = 1 можно явно разрешить дрейф. При d = 2 константа запрещена."),
  },
}

export const settings: Record<string, Record<string, Setting>> = {
  ...options,
  OlsFields: options.OlsOptions,
  PcaInput: options.PcaOptions,
  Constraint: {
    weights: options.ContrastOptions.weights,
    intercept: options.ContrastOptions.intercept,
    nullValue: options.ContrastOptions.nullValue,
  },
}
