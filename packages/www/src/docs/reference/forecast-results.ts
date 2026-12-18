import { identity, note } from "./field.ts"

const trained = {
  n: note("Length of the history passed to this fit. `Forecast.MovingAverage` uses only the last `parameters.window` rows to estimate its level and scale.",
    "Длина переданного модели обучающего ряда. Для оценки уровня и разброса `Forecast.MovingAverage` использует только последние `parameters.window` строк."),
  lastTime: note("Time key of the final training row. The first forecast is one step later.",
    "Ключ времени последней обучающей строки. Первый прогноз относится к следующему шагу."),
  step: note("Spacing of consecutive numeric time keys. Use the same units to label predictions.",
    "Разность соседних ключей времени. Для подписи прогноза используйте те же единицы."),
  parameters: note("Method-specific state needed to continue the series. Narrow on `parameters.method` before reading a level, a cycle or ARIMA history.",
    "Состояние, необходимое для продолжения ряда. Чтобы прочитать уровень, цикл или историю ARIMA, уточните вариант по `parameters.method`."),
  residualStdError: note("Estimated scale of the training errors. With no residual degrees of freedom it is `null`. A point forecast is still possible.",
    "Оценка масштаба ошибок при обучении. Если для оценки не осталось степеней свободы, равна `null`. Точечный прогноз по-прежнему возможен."),
}
const limits = {
  confidence: note("Requested nominal coverage for this interval. Measure actual coverage on held-out observations.",
    "Заданный номинальный уровень прогнозного интервала. Фактическое покрытие проверяют на отложенных наблюдениях."),
  lower: note("Prediction minus the normal critical value times `stdError`. Can be negative even for counts. Absent scale gives `null`.",
    "Из прогноза вычитается произведение нормального квантиля и `stdError`. Даже для счётчиков граница может быть отрицательной. Без оценки масштаба равна `null`."),
  upper: note("Prediction plus the same margin. Both bounds equal the prediction for a zero standard error.",
    "К прогнозу прибавляется та же поправка. При нулевой стандартной ошибке обе границы совпадают с прогнозом."),
}
const point = {
  time: note("Numeric key of the predicted observation. In a backtest this is the original held-out key.",
    "Числовой ключ прогнозируемого наблюдения. При проверке на истории берётся исходный ключ отложенной строки."),
  horizon: note("One-based lead. A value of 2 means the second observation after the forecast origin.",
    "Номер шага от единицы. Значение 2 обозначает второе наблюдение после границы обучения."),
  prediction: note("Point forecast for this single step in the original value units.",
    "Точечный прогноз на этот шаг в единицах исходной величины."),
  stdError: note("Modeled error scale at this lead, or `null` without a residual scale. Its growth with the horizon depends on the method.",
    "Расчётный масштаб ошибки на данном шаге или `null` без оценки масштаба остатков. Рост ошибки по мере удаления от границы зависит от метода."),
  ...limits,
}
const total = {
  startTime: note("First time key in the sum, one step after the training series.",
    "Первый ключ времени в сумме. Это шаг сразу за обучающим рядом."),
  endTime: note("Last time key in the sum, inclusive.", "Последний ключ времени в сумме, включительно."),
  horizon: note("Number of consecutive predicted observations in this sum.", "Число последовательных наблюдений в прогнозируемой сумме."),
  prediction: note("Sum of the point forecasts across the entire requested horizon.", "Сумма точечных прогнозов за весь заданный горизонт."),
  stdError: note("Scale of the error of the sum. A shock can affect several steps, so adding their individual variances can be wrong. Missing scale gives `null`.",
    "Масштаб ошибки суммы. Одно возмущение может повлиять на несколько шагов, поэтому простое сложение дисперсий может дать неверный ответ. Без оценки масштаба равен `null`."),
  ...limits,
}
const checked = {
  origin: note("Last time key included in this training window. All target keys follow it.",
    "Последний ключ времени, вошедший в окно обучения. Все прогнозируемые значения относятся к более поздним ключам."),
  trainSize: note("Observations actually passed to this fit. A fixed `window` can make this smaller than `initial`.",
    "Сколько наблюдений получила модель при обучении. При фиксированном `window` их может быть меньше, чем `initial`."),
  error: note("Actual minus prediction. A positive value means the model forecast too little.",
    "Факт минус прогноз. При положительной ошибке модель занизила прогноз."),
}
const metrics = {
  n: note("Number of errors in this score. With overlapping evaluation horizons (`stride < horizon`), a single time key can contribute more than once to the pooled score.",
    "Число ошибок в расчёте. При пересечении проверочных горизонтов (`stride < horizon`) один ключ времени может несколько раз повлиять на общую оценку."),
  mae: note("Mean of the absolute errors, in the same units as the target.",
    "Среднее модулей ошибок в единицах прогнозируемой величины."),
  rmse: note("Square root of the mean squared error. Large misses matter more here than in MAE.",
    "Корень из среднего квадрата ошибки. Крупные промахи влияют на него сильнее, чем на MAE."),
  bias: note("Mean signed error. A positive value indicates underprediction on average. Opposite errors can cancel.",
    "Средняя ошибка со знаком. Положительное значение говорит о занижении прогноза в среднем. Ошибки разных знаков могут компенсировать друг друга."),
  intervals: note("Rows with both bounds available. Use this as the denominator for coverage.",
    "Число строк с обеими границами интервала. Это знаменатель при расчёте покрытия."),
  coverage: note("Share of available closed intervals containing the actual value. `null` when `intervals` is zero.",
    "Доля доступных интервалов, в которые попал факт, включая совпадения с границами. При `intervals`, равном нулю, вернётся `null`."),
}

export const forecastFields = {
  FittedForecast: trained,
  ForecastSnapshot: {
    format: note("Wire format `foldy/forecast/1`. Its version is independent of your model version.",
      "Формат хранения `foldy/forecast/1`. У него своя версия, независимая от версии модели."),
    ...identity,
    bindings: note("Fingerprint of the input names, time and value expressions and method settings. The codec requires a matching fingerprint and checks `step` separately.",
      "Отпечаток имён входных полей, выражений времени и значения и настроек метода. При восстановлении кодек проверяет совпадение отпечатка и отдельно сверяет `step`."),
    ...trained,
  },
  Parameters: { method: note("Discriminant of the state union. For example, `last` is available on `naive` and `drift`, `cycle` on `seasonalNaive`.",
    "Поле для различения вариантов состояния. Например, `last` есть у `naive` и `drift`, а `cycle` у `seasonalNaive`.") },
  Prediction: point,
  ForecastTotal: total,
  CheckedPrediction: {
    ...point, ...checked,
    actual: note("Observed value held out for this time key.", "Отложенное наблюдение с этим ключом времени."),
    scaledAbsoluteError: note("Absolute error divided by the mean absolute difference at lag `scalePeriod` over the full training window for this origin. No pairs or a zero denominator gives `null`.",
      "Модуль ошибки, делённый на средний модуль разности с лагом `scalePeriod` по всему обучающему отрезку для этой границы. Без пар или при нулевом знаменателе равен `null`."),
  },
  CheckedTotal: {
    ...total, ...checked,
    actual: note("Sum of the held-out observations from `startTime` through `endTime`.",
      "Сумма отложенных наблюдений от `startTime` до `endTime` включительно."),
  },
  ErrorMetrics: metrics,
  Accuracy: {
    ...metrics,
    mase: note("Mean of the individually scaled absolute errors. One unavailable scale makes MASE `null` for the entire score. Below 1 means smaller errors on average than the training benchmark on this scale.",
      "Среднее модулей ошибок после деления каждого на свой масштаб. Если хотя бы один масштаб недоступен, MASE для всего расчёта равна `null`. Значение ниже 1 указывает, что в среднем нормированная ошибка меньше ориентира по обучающим данным."),
  },
  Backtest: {
    folds: note("Number of origins with a full horizon. For n observations this is `floor((n - initial - horizon) / stride) + 1`.",
      "Число границ обучения с полным горизонтом проверки. Для n наблюдений равно `floor((n - initial - horizon) / stride) + 1`."),
    metrics: note("Pool every error at every lead. Check `metrics.n` against `folds × horizon`.",
      "Общая оценка по всем ошибкам на каждом шаге. Значение `metrics.n` должно равняться `folds × horizon`."),
    totalMetrics: note("Score one sum per origin. For weekly orders on daily data, set `horizon: 7` and `stride: 7` and align the first origin with the order schedule.",
      "Оценка ошибок сумм, по одной сумме на границу. Для еженедельных заказов по дневным данным задайте `horizon: 7` и `stride: 7`, а первую границу согласуйте с днём заказа."),
    byHorizon: note("Array ordered by lead. Its first element scores all one-step forecasts, including those from later origins.",
      "Массив по возрастанию номера шага. Первый элемент оценивает все прогнозы на один шаг, в том числе с поздних границ."),
    predictions: note("Local frame with one `CheckedPrediction` per origin and lead. Use both `origin` and `horizon` as the key.",
      "Локальный фрейм со строкой `CheckedPrediction` на каждую пару границы и шага. Для ключа нужны и `origin`, и `horizon`."),
    totals: note("Local frame with one `CheckedTotal` per origin. Opposite errors within the horizon can cancel in the total.",
      "Локальный фрейм с одной строкой `CheckedTotal` на границу. Ошибки разных знаков внутри горизонта могут компенсироваться в сумме."),
  },
}
