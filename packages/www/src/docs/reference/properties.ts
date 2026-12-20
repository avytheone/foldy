import { t, type Text } from "../ideas.ts"
import { settings } from "./options.ts"
import type { SymbolInfo } from "./extract.ts"
import { identity, note, type Note } from "./field.ts"
import { sample, statistics } from "./stats-results.ts"
import { receiverFields } from "./receiver-fields.ts"
import { frameFields } from "./frame-results.ts"
import { ioFields } from "./io-fields.ts"
import { testResults } from "./test-results.ts"
import { fitResults } from "./fit-results.ts"
import { qualityFields } from "./quality-results.ts"
import { forecastFields } from "./forecast-results.ts"

// The compiler owns property names and types. Describe decisions that the
// declaration alone cannot communicate, especially on returned values.
const fit = note(
  "Each run reads a training frame and returns an independent fit. The caller supplies the source services and `Frame.Executor`. Training can fail with `StatsError`. The result is not installed as `Current` automatically.",
  "Каждый запуск читает обучающий фрейм и возвращает отдельную обученную модель. Нужны сервисы источника и `Frame.Executor`. При обучении возможна ошибка `StatsError`. Выбор модели для `Current` остаётся за приложением.")
const declaration = {
  ...identity, fit,
  Fitted: note(
    "Schema codec for saving and restoring a fit. The first access prepares the formula synchronously. Invalid settings can throw here. Use the same declaration to restore the saved data.",
    "Кодек Schema для сохранения и восстановления модели. Первое обращение синхронно подготавливает формулу, при неверных настройках возможно исключение. Для загрузки нужно то же объявление модели."),
  Current: note(
    "Provide a fit with `Effect.provideService` or a layer. The key depends only on model kind, `id` and `version`. Different formulas or units need distinct ids or versions. A shared key can silently select the wrong fit.",
    "Предоставьте модель через `Effect.provideService` или слой. Ключ зависит только от вида модели, `id` и `version`. При смене формулы или единиц задайте другой идентификатор или версию. Совпадение ключей может незаметно подставить чужую модель."),
}
const regression = note(
  "Read `Current` and return a lazy scoring frame inside an Effect. Only the fields in `requires` are needed. Use `Frame.collect` to evaluate the new column.",
  "Получает модель из `Current` и возвращает в Effect ленивый фрейм с прогнозом. Достаточно полей из `requires`. Для расчёта нового столбца вызовите `Frame.collect`.")
const predict = note(
  "Build a lazy scoring frame using this fit directly. A column named by `as` must be fresh. Invalid numeric bindings can fail at execution with `finite-projection-binding`.",
  "Строит ленивый фрейм с прогнозом по этой модели. Имя из `as` должно быть свободно. Недопустимые значения признаков при выполнении могут дать ошибку `finite-projection-binding`.")
const moment = (kind: Text) => note(
  kind.en + " The default `ddof` is 1. The result is `null` when the count is at most `ddof`. Validate nonnegative integer degrees of freedom before calling.",
  kind.ru + " По умолчанию `ddof` равен 1. Если наблюдений не больше `ddof`, результат равен `null`. До вызова проверьте, что поправка целая и неотрицательная.")

export const notes: Record<string, Record<string, Note>> = {
  ...settings,
  ...qualityFields,
  ...forecastFields,
  ...statistics,
  ...testResults,
  ...fitResults,
  ...frameFields,
  ...receiverFields,
  ...ioFields,
  LagWindow: {
    lag: note("Look back by a positive safe integer number of rows, default 1. Count gaps. Outside the partition return `null`.",
      "Отсчитывает строки назад вместе с пропусками. Расстояние задаётся положительным безопасным целым числом, по умолчанию 1. За границей раздела вернётся `null`.", "w.lag window.lag"),
    lead: note("Look ahead by a positive safe integer number of rows, default 1. Count gaps. Outside the partition return `null`.",
      "Отсчитывает строки вперёд вместе с пропусками. Расстояние задаётся положительным безопасным целым числом, по умолчанию 1. За границей раздела вернётся `null`.", "w.lead window.lead"),
    forwardFill: note("Keep the current value or carry the latest known value forward within the partition. Leading gaps stay `null`.",
      "Сохраняет текущее значение или переносит последнее известное в пределах раздела. До первого замера остаётся `null`.", "w.forwardFill window.forwardFill"),
    backwardFill: note("Keep the current value or borrow the next known value within the partition. Trailing gaps stay `null`. Beware of future data.",
      "Сохраняет текущее значение или берёт следующее известное в пределах раздела. После последнего замера остаётся `null`. Учитывайте риск заглянуть в будущее.", "w.backwardFill window.backwardFill"),
    rowNumber: note("Count from 1 within each ordered partition. Even complete ties receive different positions in input order.",
      "Нумерует строки каждого раздела с 1. При полном совпадении ключей присваивает разные номера в порядке входа.", "w.rowNumber window.rowNumber"),
  },
  WholePartitionWindow: {
    max: note("Give every row the highest known value in its partition, including rows with no observation. A partition without any known values gets `null`.",
      "Возвращает каждой строке максимум известных значений в разделе, в том числе строкам без измерения. В разделе без единого измерения вернётся `null`.", "w.max window.max"),
  },
  "Frame.ExecutorService": {
    check: note("Check plan structure and supported operations without opening the source. A valid plan can still fail on data or export policy.",
      "Проверяет структуру плана и поддержку операций без открытия источника. При запуске возможны ошибки данных или запрет выгрузки.", "executor.check", "Frame.check"),
    execute: note("Return rows to `Frame.collect` or `Frame.preview`. A preview may stop at its length. An exceeded collection limit must fail with `Frame.OutputLimitExceeded`.",
      "Возвращает строки для `Frame.collect` или `Frame.preview`. Просмотр может остановиться на заданном размере. Превышение предела сбора требует ошибки `Frame.OutputLimitExceeded`.", "executor.execute"),
    stream: note("Yield rows for `Frame.stream` or `Frame.run`. Propagate source failures and release resources even on early termination. Optional in `Frame.Executor.make`.",
      "Отдаёт строки для `Frame.stream` или `Frame.run`. Передавайте ошибки источника и освобождайте ресурсы даже при ранней остановке. В `Frame.Executor.make` метод необязателен.", "executor.stream", "Frame.stream"),
    write: note("Execute a supported native export. Validate the target and permissions before reading the plan. Optional in `Frame.Executor.make`.",
      "Выполняет поддерживаемую нативную выгрузку. До чтения проверьте назначение и разрешения. В `Frame.Executor.make` метод необязателен.", "executor.write", "Frame.write"),
    quantile: note("Reduce a numeric series to one value. A series with no known observations gives `null`. Optional in `Frame.Executor.make`.",
      "Вычисляет одно значение по числовой серии. Если известных наблюдений нет, вернётся `null`. В `Frame.Executor.make` метод необязателен.", "executor.quantile", "Frame.quantile"),
    materialize: note("Own the stored table for the duration of the supplied scope. Later reads must report `Frame.ExpiredMaterialization`. Optional in `Frame.Executor.make`.",
      "Хранит таблицу до закрытия переданной области видимости. Позднее чтение должно вернуть `Frame.ExpiredMaterialization`. В `Frame.Executor.make` метод необязателен.", "executor.materialize", "Frame.materialize"),
  },
  FileWriterService: {
    publish: note("Write through the supplied `StagedFile` and return the callback’s result after publication. A cleanup error may arrive after the file became visible. Check the target before retrying.",
      "Запишите данные через переданный `StagedFile`. После публикации сервис вернёт результат функции записи. Ошибка очистки возможна уже после появления файла. Перед повтором проверьте назначение.", "writer.publish"),
  },
  EmpiricalDistribution: {
    ...sample,
    cdf: note("Fraction at or below `x`, including every tied value. Returns NaN at NaN.",
      "Доля значений до `x` включительно. Учитываются все совпадения. На NaN вернётся NaN.", "empirical.cdf"),
    survival: note("Fraction strictly above `x`. With ties at `x`, none of those observations count.",
      "Доля значений строго выше `x`. Все наблюдения, равные `x`, исключаются из числителя.", "empirical.survival"),
    quantile: note("Return an Effect selecting an observed value, with no interpolation. The endpoints 0 and 1 return the minimum and maximum. Outside [0, 1] expect `StatsError`.",
      "Возвращает Effect, который выбирает наблюдавшееся значение без интерполяции. Для 0 и 1 вернутся минимум и максимум. Вне [0, 1] возникает `StatsError`.", "empirical.quantile"),
  },
  Definition: { fit },
  ModelDefinition: {
    ...declaration,
    fit: { ...fit, aliases: ["Model.fit", "Sales.fit"] },
    Fitted: { ...declaration.Fitted, aliases: ["Model.Fitted", "Sales.Fitted"] },
    Current: { ...declaration.Current, aliases: ["Model.Current", "Sales.Current"], example: "Current" },
  },
  OlsModel: { ...declaration, predict: { ...regression, aliases: ["Sales.predict", "Cost.predict"], example: "Stats.fit" } },
  GlmModel: { ...declaration, predict: { ...regression, aliases: ["Visits.predict"] } },
  PcaModel: {
    ...declaration,
    project: note("Use the fit in `Current` to add the named component scores to a lazy frame. Training-only ordering fields are unnecessary when projecting.",
      "Берёт модель из `Current` и добавляет в ленивый фрейм столбцы с координатами компонент. Ключи порядка, нужные только для обучения, можно опустить.", "Profile.project Size.project"),
  },
  NamedOls: { ...fitResults.NamedOls, predict: { ...predict, aliases: ["model.predict"], example: "Stats.Ols" } },
  NamedGlm: { ...fitResults.NamedGlm, predict: {
    ...predict,
    text: t("Build a lazy frame of response-scale means. A logit link produces a probability. A Poisson model with exposure requires the exposure at prediction time too.",
      "Строит ленивый фрейм со средними на шкале отклика. Для логита это вероятность. Пуассоновской модели с экспозицией значение экспозиции нужно и при применении."),
  } },
  NamedPca: {
    ...fitResults.NamedPca,
    project: note("Compute component scores with this fit’s training centers, scales and loadings. The result is a lazy frame. Output names must be free on the input rows.",
      "Вычисляет координаты по центрам, масштабам и нагрузкам из обучения. Результат — ленивый фрейм. Имена новых столбцов должны быть свободны во входных строках.", "model.project"),
  },
  ForecastModel: {
    ...identity,
    fit: { ...fit, aliases: ["Demand.fit"] },
    Current: { ...declaration.Current, aliases: ["Demand.Current"] },
    Fitted: { ...declaration.Fitted, aliases: ["Demand.Fitted"], example: "Forecast.fit" },
    predict: note("Read the fit from `Current`. The Effect returns a local frame of forecasts, one row per lead. Use `Frame.collect` with `Frame.local` to read it.",
      "Получает модель из `Current`. Effect возвращает локальный фрейм с одной строкой на шаг прогноза. Прочитайте его через `Frame.collect` с `Frame.local`.", "Demand.predict"),
    total: note("Read the fit from `Current` and estimate the sum over the requested horizon. The Effect returns a `ForecastTotal` directly. No collection is required.",
      "Получает модель из `Current` и оценивает сумму за заданный горизонт. Effect возвращает `ForecastTotal` сразу, без сбора строк.", "Demand.total"),
    backtest: note("At each cutoff, refit on the training history up to and including the row at `origin`. `initial`, `horizon` and `stride` count observations. Check `Backtest.totalMetrics` when the decision uses a sum.",
      "На каждой границе заново обучает модель по истории до строки с ключом `origin` включительно. Параметры `initial`, `horizon` и `stride` измеряются в наблюдениях. Если решение зависит от суммы, проверьте `Backtest.totalMetrics`.", "Demand.backtest", "CheckedPrediction"),
  },
  FittedForecast: {
    ...forecastFields.FittedForecast,
    predict: note("Forecast from this fit without rereading the series. Supply a positive integer `horizon`. Collect the local result frame separately. Prediction bounds can be `null` when uncertainty cannot be estimated.",
      "Строит прогноз по этой модели без повторного чтения ряда. Укажите целый положительный `horizon`, затем прочитайте локальный фрейм. Если оценить неопределённость нельзя, границы прогнозного интервала могут быть равны `null`.", "forecast.predict"),
    total: note("Estimate a single horizon total from this fit. Its uncertainty accounts for dependence between steps. Use the total’s own limits. Adding the stepwise limits ignores shared errors.",
      "Оценивает итог за горизонт по этой модели. Неопределённость учитывает зависимость между шагами. Берите границы интервала для итога. При сложении границ отдельных интервалов теряется связь между ошибками.", "model.total forecast.total"),
  },
  Float64Moments: {
    add: note("Add one finite `x`. For paired statistics, supply a finite `y` on every call. Skip any incomplete pair before updating the state.",
      "Добавляет одно конечное `x`. Для парных статистик при каждом вызове передавайте конечное `y`. Пропускайте неполные пары до обновления состояния."),
    addDifference: note("Record one observation of x − y before rounding. This is a univariate sample of differences, suitable for estimating their spread.",
      "Добавляет одно значение x − y до округления. Получается одномерная выборка разностей, для которой можно оценить разброс."),
    count: note("Number of updates since construction, initially zero.", "Число добавленных наблюдений с момента создания. Начальное значение — ноль."),
    mean: note("Return the mean of x, or `null` for an empty accumulator.", "Возвращает среднее по x или `null` для пустого накопителя."),
    difference: note("Subtract a reference value or another sample’s mean and then the optional offset (default 0). An empty sample on either side gives `null`.",
      "Вычитает опорное значение или среднее другой выборки, затем смещение (по умолчанию ноль). Если одна из выборок пуста, вернётся `null`."),
    variance: moment(t("Sum squared deviations of x and divide by `count - ddof`.", "Делит сумму квадратов отклонений x от среднего на `count - ddof`.")),
    stdDev: moment(t("Compute the standard deviation of x, in the original units.", "Вычисляет стандартное отклонение x в исходных единицах.")),
    covariance: moment(t("Use pairs to estimate covariance.", "Вычисляет ковариацию по парам.")),
    correlation: note("Pearson correlation of a paired sample. Returns `null` for an empty sample or zero spread on either axis.",
      "Корреляция Пирсона для парной выборки. Возвращает `null` для пустой выборки или при нулевом разбросе хотя бы по одной оси."),
    finish: note("Use a `MomentSpec` to choose a reduction of the accumulated observations. It dispatches on the operator and correction only. Evaluate the expressions and call `validateMoment` before reducing.",
      "Выбирает итоговую статистику по `MomentSpec`. Для уже накопленных измерений использует только операцию и поправку. Вычислите выражения и вызовите `validateMoment` до расчёта."),
  },
}

// Render a property anchor in the compiler's multiline declaration when
// possible. Specialized, inherited and annotated properties get their own line.
export function declarationPositions(entry: SymbolInfo) {
  const available = new Set(entry.fields.map(f => f.name))
  const positions = new Map<number, string>()
  for (const match of entry.declaration.matchAll(/^    (?:readonly )?([\w$]+)(?=[?:(<])/gm)) {
    const name = match[1]!
    if (!available.delete(name)) continue
    positions.set(match.index! + match[0].length - name.length, name)
  }
  return positions
}
export function propertyAliases(name: string) {
  const keys = Object.entries(notes[name] ?? {}).flatMap(([key, info]) =>
    (info.aliases ?? []).map(alias => [alias, key]))
  return keys.length ? Object.fromEntries(keys) as Record<string, string> : undefined
}

export function defaultText(info: Note, en: boolean) {
  if (info.defaultValue === undefined) return ""
  return (en ? "Default " : "По умолчанию ") + "`" + JSON.stringify(info.defaultValue) + "`."
}
