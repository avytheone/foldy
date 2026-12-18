# Справочник по статистике

Импортируйте `Stats`, `Distribution` и `StatsError` из `@foldy/stats`. [Общий справочник API](/foldy/ru/docs/api.md) описывает фреймы, файлы, вызовы моделей и Effect Atom.

[Открыть интерактивный пример](/foldy/ru/docs/stats-api/#demo-api-search)

[Модели](/foldy/ru/docs/stats-api/#объявления-моделей) · [Распределения](/foldy/ru/docs/stats-api/#конструкторы-распределений) · [Сводки](/foldy/ru/docs/stats-api/#сводки-и-оценка-параметров) · [Матрицы](/foldy/ru/docs/stats-api/#связи-и-матрицы) · [Тесты](/foldy/ru/docs/stats-api/#тесты-и-интервалы) · [Регрессия](/foldy/ru/docs/stats-api/#регрессия-и-прогноз) · [Диагностика и PCA](/foldy/ru/docs/stats-api/#диагностика-и-главные-компоненты)

Сначала выберите вопрос. Что происходит обычно и где есть задержки? Сравните [среднее и медиану](/foldy/ru/docs/stats.md), затем посмотрите [гистограмму](/foldy/ru/docs/resampling.md). Насколько надёжно среднее? Если наблюдения собраны группами, попробуйте [бутстреп по группам](/foldy/ru/docs/resampling/#сохраните-связь-дней-одной-недели).

Для проверки изменения решите, что будете сравнивать. Для времени двух версий на одинаковых входах подойдёт [парный тест](/foldy/ru/docs/mean-tests.md), для числа успехов из всех попыток — [сравнение долей](/foldy/ru/docs/proportions.md). Чтобы предсказать новое значение по известным условиям, начните с [регрессии](/foldy/ru/docs/regression.md).

Для прогноза по регулярному временному ряду используйте [`@foldy/forecast`](/foldy/ru/docs/forecast-api.md). Через `@foldy/stats/adapter` пакеты Foldy получают общие функции проверки выборок, объявления моделей, кодирования и численных расчётов.

## Объявления моделей

[Объявите модель](/foldy/ru/docs/models.md) через `class Sales extends Stats.Ols(id, options) {}`. Задайте уникальный непустой идентификатор и целую положительную `version`. Два набора схем описывают типы уже декодированных полей. `requires` нужен при обучении и прогнозе. `trainOnly` добавляет поля для отклика или ключа сортировки. Указывайте каждое поле один раз.

| Метод | Вход | Результат |
| --- | --- | --- |
| `Stats.Ols` | `id`, `{ version, requires, trainOnly, response, predictors, as?, covariance?, ... }` | Линейная модель с `fit`, `predict`, `Current` и `Fitted`. Тип результата обучения — `NamedOls`. · [Что предсказывает прямая](/foldy/ru/docs/regression.md) |
| `Stats.Glm` | Те же поля с `family` и необязательной экспозицией Пуассона `exposure` вместо `covariance` | Объявление с результатом `NamedGlm`. Для признаков и экспозиции доступны только поля `requires`. · [Число событий или вероятность](/foldy/ru/docs/generalized-models.md) |
| `Stats.Pca` | `id`, `{ version, requires, trainOnly, columns, axes, rowOrder, ... }` | Объявление с результатом `NamedPca`. Вызов `model.project(frame)` добавляет все оси. `yield* Profile.project(frame)` берёт модель из `Profile.Current`. · [Зачем сокращать число признаков](/foldy/ru/docs/resampling/#сопоставьте-несколько-признаков) |
| `Stats.fit` | `frame, Sales` или `Sales` в цепочке | Тот же Effect, что и у `Sales.fit(frame)`. Сохраняет ошибки и зависимости источника. |

Объявления принимают параметры обучения и выборки соответствующих функций ниже. Вызов `model.predict(frame)` добавляет столбец с именем из `as` (по умолчанию `prediction`). Вызов `yield* Sales.predict(frame)` получает обученную модель из `Sales.Current`. Оба плана ленивые. Используйте `Stats.predict`, чтобы сменить имя результата или привязку, и `Stats.project`, чтобы выбрать отдельные оси.

Тип объявления — `typeof Sales`, обученного значения — `typeof Sales.Fitted.Type`, снимка — `typeof Sales.Fitted.Encoded`. Пакет экспортирует типы базовых классов `OlsModel`, `GlmModel` и `PcaModel`. Если столбец прогноза назван `expectedSales`, тип строки меняется с `A` на `Scored<A, "expectedSales">`. Имя должно быть свободно во всех вариантах `A`.

`Sales.Fitted` — кодек Effect Schema с версией. `Schema.fromJsonString(Sales.Fitted)` сохраняет результат обучения в JSON и восстанавливает его без чтения источника. Несовместимый снимок даёт `SchemaError`. Для разового анализа можно вызвать напрямую `Stats.ols`, `Stats.glm` и `Stats.pca`.

[Методы класса и обученной модели](/foldy/ru/docs/api/#классы-моделей) · [Обучение и сохранение](/foldy/ru/docs/examples/stats/sales.md) · [Оценка ошибки](/foldy/ru/docs/examples/stats/holdout.md) · [Реактивный прогноз](/foldy/ru/docs/examples/stats/what-if.md)

## Оптики в аргументах

[Оптику поля](/foldy/ru/docs/optics.md) из `Offer.optic("price")` или `Frame.field(Offer, "price")` можно передавать наравне с функцией чтения. Вызовы `Stats.describe(price)`, `Stats.describe({ value: price })` и `Stats.describe({ value: $ => $.price })` читают один столбец. Поддерживается и форма `Stats.describe(frame, price)`. Для `missing`, `maxRows` и настроек метода используйте объект параметров.

- **Одно измерение.** В `describe`, `empirical`, `tTest` и `jarqueBera` достаточно передать числовое поле, если подходят настройки по умолчанию. Если тест требует эталонное распределение или вероятность, укажите их явно.
- **Несколько входов.** Сохраните `const pair = Stats.correlation({ x: price, y: copies })` и передавайте его любому совместимому фрейму. Чтобы ограничить выборку, вызовите `catalog.pipe(Frame.select(available), pair)`. Каждое поле читает только свой столбец. Для любого аргумента можно задать функцию, например `group: $ => $.copies.gt(2)`.
- **Именованные признаки.** В `predictors: { ask: price, visitors }` или `columns: { price, double: $ => $.copies.mul(2) }` ключи задают имена признаков. Работает и форма `predictors: $ => ({ ask: $.price })`. При смене источника в `predict` и `project` сохраняйте имена признаков обученной модели. Для сортировки в PCA массив `rowOrder` принимает имена и поля.
- **Выражения и значения.** Внутри `Frame.summarize` передайте выражение в `Stats.histogram(price.read($), options)`. Для `Stats.estimate` нужны конкретные значения признаков. Сценарии в памяти удобно строить через `Frame.vary` и `price.lens`.

Тип `Column<Row, number>` описывает числовое поле или селектор, а `Columns<Row, "ask" | "visitors">` — набор числовых признаков. Для явной типизации параметров подходит `WithFields<OlsOptions<Row, "ask">>`. Функции типов `Selector` и `NumericColumns` по-прежнему можно вызывать напрямую. [Пример для запуска](/foldy/ru/docs/examples/stats/offer-prices.md)

## Выполнение и ошибки

Методы анализа фреймов принимают `Stats.describe(frame, options)` и `frame.pipe(Stats.describe(options))`. Тип `Analysis<B, E, R>` сохраняет ошибки источника `E` и сервисы `R`. Полная сигнатура — `Effect.Effect<B, E | Frame.Failure | StatsError, R | Frame.Executor>`. Подключайте [исполнителя](/foldy/ru/docs/layers.md) на границе приложения. Сервис с обученной моделью нужен только для вызовов через `Current`. Тип `Stats.Engine<"describe" | "fit">` позволяет передать функции анализа только нужные методы.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats } from "@foldy/stats"

const data = Frame.fromRows([{ sales: 3 }])
const report = data.pipe(
  Stats.tTest({ value: $ => $.sales }),
  Effect.catchTag("StatsError", error =>
    error.reason === "InsufficientData" ? Effect.succeed(null) : Effect.fail(error)),
)
console.log(await Effect.runPromise(report.pipe(Effect.provide(Frame.local))))
```

В `SampleOptions` входят `maxRows` и `missing`. Каждый анализ выбирает нужные столбцы и собирает наблюдения в памяти. `maxRows` ограничивает число строк проекции **до** удаления пропусков. По умолчанию ограничения нет. При превышении возвращается `OutputLimitExceeded`. Режим `missing: "drop"` по умолчанию исключает строку целиком при null или undefined в выбранных значениях. В режиме `"fail"` такое наблюдение приводит к ошибке. Проверяйте `n` и `dropped` в результате. Для PCA и временных рядов нужны полные данные.

`Selector<A, V>` строит по `Frame.Fields<A>` выражение строки, которое допускает пропуск. Числовые наблюдения должны быть конечными. `Category` — строка, логическое значение, bigint или конечное число. Ошибки фрейма и источника остаются отдельными от `StatsError`.

| Ошибка или причина | Что проверить |
| --- | --- |
| `StatsError` | Проверьте `reason` и необязательные `cause` и `row`. Имя роли доступно при `typeof error.column === "string"`. В Bun вместо отсутствующей роли может оказаться числовая позиция из Error. |
| `InvalidArgument` | Настройки, вероятность, уровень доверия или метод |
| `SelectorFailed` | Исходное исключение в `cause` |
| `InvalidObservation` | Ячейку, область значений, повтор ключа или разрыв временного ряда. Если указаны `row` и `column`, номер строки начинается с 1, столбец задан ролью или именем признака. |
| `InsufficientData` | Полные наблюдения и остаточные степени свободы |
| `ConstantSample` | Нужен ли методу разброс значений |
| `SingularDesign` | Линейную зависимость признаков или ограничений, единичный рычаг при HC3 |
| `NoConvergence` | Разделимость, лимит итераций и численную сходимость |
| `NumericRange` | Выход за доступный числовой диапазон |

## Конструкторы распределений

Сначала решите, какие ответы возможны. Счётчик результатов принимает отдельные значения, например 0, 1, 2. Для него подойдёт **дискретное** распределение. Время между запросами может принять любое значение в интервале. Его удобно описывать **непрерывным** распределением. Сравните форму модели с [наблюдениями](/foldy/ru/docs/distributions.md) или загляните в [галерею распределений NIST](https://www.itl.nist.gov/div898/handbook/eda/section3/eda366.htm).

`yield* Distribution.normal()` возвращает неизменяемое непрерывное распределение. `yield* Distribution.poisson({ rate: 6 })` возвращает дискретное. Каждый конструктор — Effect с ошибкой `StatsError`, которому не нужен исполнитель. Параметры передаются одним объектом.

| Непрерывное | Параметры и соглашения | Когда пригодится |
| --- | --- | --- |
| `Distribution.normal` | `mean = 0`, `stdDev = 1` | Шум измерения примерно симметричен относительно обычного значения. |
| `Distribution.logNormal` | `meanLog = 0`, `stdDevLog = 1` в шкале натурального логарифма | Время всегда положительное, иногда очень большое. Логарифмы похожи на колокол. |
| `Distribution.uniform` | `min = 0`, `max = 1`, строго по возрастанию | Выбрать случайную задержку. Отрезки одной длины равновероятны. |
| `Distribution.exponential` | `rate`, среднее `1 / rate` | Сколько ждать следующей заявки при независимых поступлениях с постоянной частотой? |
| `Distribution.gamma` | `shape` и `rate`, среднее `shape / rate` | Сколько ждать нескольких таких заявок? Число заявок задаёт форму. |
| `Distribution.beta` | `alpha`, `beta` на [0, 1] | Описать меняющуюся долю, например долю занятого процессорного времени за минуту. |
| `Distribution.weibull` | `shape`, `scale` | Описать время до отказа, когда риск меняется с возрастом устройства. |
| `Distribution.studentT` | `df`, центр в нуле, единичный масштаб | Проверить среднее, когда разброс приходится оценивать по самой выборке. |
| `Distribution.chiSquare` | `df` | Проверить, насколько фактические количества расходятся с ожидаемыми. |
| `Distribution.f` | `df1` для числителя, `df2` для знаменателя | Сопоставить разброс между группами с разбросом внутри групп в ANOVA. |

| Дискретное | Параметры и возможные значения | Когда пригодится |
| --- | --- | --- |
| `Distribution.bernoulli` | `probability`, 0 или 1 | Пройдёт ли один запрос? |
| `Distribution.binomial` | Целое `trials` в [0, 10⁸], `probability`, число успехов | Сколько из десяти независимых попыток с одинаковым шансом на успех сработают? |
| `Distribution.poisson` | `rate` в [0, 10⁸], количество от 0 | Сколько заявок придёт за час при независимых поступлениях с постоянной частотой? |
| `Distribution.geometric` | `probability > 0`, число испытаний до первого успеха включительно, от 1 | Сколько попыток потребуется до первого успеха? |
| `Distribution.negativeBinomial` | Целое `successes` в [1, 10⁸], `probability > 0`, число неудач до заданного числа успехов | Сколько неудач будет до третьего успеха? |

Вероятности задаются в [0, 1]. Масштабы, стандартные отклонения и интенсивности непрерывных законов положительны. Параметры формы, включая alpha и beta, и степени свободы лежат в [10⁻⁸, 10⁸]. Неопределённые теоретические моменты дают `null`. Если момент определён, но выходит за пределы конечных Float64, конструктор вернёт ошибку.

## Запросы к распределению

Здесь `law` — результат конструктора, например `yield* Distribution.normal()`. У всех законов есть `name`, `kind`, `mean` и `variance`. [Пример с запасом пластинок](/foldy/ru/docs/distributions.md) показывает расчёт дискретного хвоста.

| Метод | Вход | Результат |
| --- | --- | --- |
| `law.cdf` | `x` | Вероятность X ≤ x. |
| `law.survival` | `x` | Вероятность X > x. Используйте для малых правых хвостов. |
| `law.pdf` | `x` | Плотность непрерывного распределения. |
| `law.logPdf` | `x` | Натуральный логарифм плотности. |
| `law.pmf` | `k` | Вероятность дискретного значения. Для нецелого `k` равна нулю. |
| `law.logPmf` | `k` | Натуральный логарифм вероятности. |
| `law.quantile` | `p` | Effect с нижним квантилем. Для счётных данных — наименьшее допустимое значение с CDF ≥ p. |
| `law.inverseSurvival` | `q` | Effect с обратной функцией верхнего хвоста без вычитания из единицы. |
| `law.draw` | — | `yield* law.draw` даёт одно значение от сервиса случайных чисел Effect. |
| `law.sample` | `n` | Effect с массивом из `n` значений. Для воспроизведения используйте `Random.withSeed`. |

Логарифм нуля равен `-Infinity`. Плотность может быть бесконечной на границе области значений. Крайние квантили тоже могут быть бесконечными. Для генерации используется метод обратной функции с конечной точностью. Очень малые вероятности могут округляться до нуля.

## Сводки и оценка параметров

Как читать `Stats.describe`? Сначала проверьте, сколько наблюдений вошло в расчёт (`n`) и сколько пропущено (`dropped`). Сравните среднее (`mean`) с медианой (`median`). Для разброса **отдельных замеров** посмотрите на `stdDev`. Для точности **оценки среднего** по независимым замерам смотрите на стандартную ошибку `standardError`.

| Метод | Селекторы и настройки | Результат |
| --- | --- | --- |
| `Stats.describe` | Поле или `value`, `ddof = 1` | `mean`, `variance`, `stdDev`, `standardError`, `min`, `q1`, `median`, `q3`, `max`, `iqr`, `mad`, `skewness`, `excessKurtosis` |
| `Stats.empirical` | Поле или `value` | Ступенчатые `cdf`, `survival` и `quantile` в виде Effect, возвращающий наблюдаемое значение |
| `Stats.fitDistribution` | `value`, `family` | `parameters`, `distribution`, `logLikelihood`, `aic`, `bic` |
| `Stats.histogram` | Выражение группы с `breaks`, `closed: "left"`, `tails: "keep"` | Счётчики с обоими хвостами. Применяется внутри `Frame.summarize` с `Frame.local`. · [Как увидеть редкие задержки](/foldy/ru/docs/resampling.md) |
| `Stats.bootstrapMean` | `value`, `clusterBy`, `resamples = 5000`, `random.seed = 1`, `interval.confidence = 0.95` | Среднее по строкам `mean`, процентильные границы `lower` и `upper`, для фреймов также `clusters` и размер выборки · [Как выбирать группы](/foldy/ru/docs/resampling/#сохраните-связь-дней-одной-недели) |

В `describe` применяются линейная интерполяция по позиции `(n - 1) × p`, медиана абсолютных отклонений от медианы без масштабирования и скорректированные оценки формы. При `n ≤ ddof` дисперсия и производные от неё величины равны null. Для асимметрии нужны три строки, для эксцесса четыре, в обоих случаях с положительным разбросом. `ddof` — неотрицательное целое в безопасном диапазоне.

`fitDistribution` использует явные оценки максимального правдоподобия для `normal`, `logNormal` (положительные значения), `exponential` (неотрицательные), `poisson` (неотрицательные целые в безопасном диапазоне) и `bernoulli` (логические значения или 0/1). У логнормального и экспоненциального распределений сдвиг равен нулю. Для нормального масштаба делитель равен `n`. Для `gamma` и `weibull` нужны положительные значения, для `beta` — непрерывные доли строго между нулём и единицей. В трёх последних семействах параметры [оцениваются численно](/foldy/ru/docs/distributions.md), для этого нужен разброс значений.

`bootstrapMean` выбирает целые кластеры с возвращением. `sampling.count` по умолчанию равно числу кластеров. Порядок задаётся первым появлением. Детерминированный генератор xorshift32 использует ненулевой беззнаковый 32-битный seed независимо от `Random.withSeed`. [Вариант для массива](/foldy/ru/docs/source-parity.md) принимает поля или функции от строк и возвращает Effect без исполнителя. В массиве нужны конечные числа, а в ключах кластеров — строки или конечные числа. Для обработки пропусков используйте фрейм.

## Связи и матрицы

`method` выбирает `"pearson"` (по умолчанию), `"spearman"` или `"kendall"`. Для Спирмена берутся усреднённые ранги, для Кендалла используется τ-b. Подробнее о проверке гипотез и ограничениях — в главе [Корреляции](/foldy/ru/docs/correlation.md).

| Метод | Вход | Результат |
| --- | --- | --- |
| `Stats.correlation` | `x`, `y`, `method` | `coefficient`, `alternative`, `pValue`, `inference`, `confidenceInterval` (только Пирсон при n > 3). Нужно n ≥ 3. · [Как выбрать вид связи](/foldy/ru/docs/correlation/#выберите-вид-связи) |
| `Stats.correlationMatrix` | `columns`, `method` | Имена `columns` и `values[a][b]`, null для постоянного столбца. Нужно n ≥ 2. |
| `Stats.covarianceMatrix` | `columns`, `ddof = 1` | `columns` и `values[a][b]` на общей выборке. Нужно n > ddof. |

Для расчёта по группам используйте [Frame.variance, Frame.stdDev, Frame.covariance и Frame.correlation](/foldy/ru/docs/aggregation.md) в запросе.

## Тесты и интервалы

Для направленных проверок `alternative` принимает `"two-sided"` (по умолчанию), `"greater"` или `"less"`. Если предусмотрен интервал, `confidence` по умолчанию равен 0,95 и лежит строго между 0 и 1. В `confidenceInterval` входят `level`, `lower` и `upper`. Значение null обозначает неограниченную границу. Если не указано иное, перечисленные тесты возвращают `statistic`, `pValue`, `n` и `dropped`.

[Тесты для средних](/foldy/ru/docs/mean-tests.md) используют `nullValue = 0` и возвращают `method`, `estimate`, `standardError`, `df`, `cohensD` и доверительный интервал. Для двух независимых выборок нужен логический признак группы. Группа true идёт первой.

| Метод | Вход | Результат |
| --- | --- | --- |
| `Stats.tTest` | Поле или `value` | Одновыборочный t-тест, n ≥ 2 |
| `Stats.pairedTTest` | `x`, `y` | t-тест по разностям x − y, хотя бы две пары · [Как измерить выигрыш](/foldy/ru/docs/mean-tests.md) |
| `Stats.independentTTest` | `value`, `group`, `variance` | `"welch"` по умолчанию или `"pooled"`. От двух на группу. Также `nTrue`, `nFalse`, `meanTrue`, `meanFalse`. |
| `Stats.binomialTest` | `success`, `probability` | Точный тест для логических значений. `successes`, `proportion` и интервал Клоппера — Пирсона. |
| `Stats.fisherExact` | `group`, `success` | Логические столбцы, таблица `observed` 2 × 2, порядок true/false по обеим осям. Выборочное `oddsRatio` может быть бесконечным. |
| `Stats.chiSquareTest` | `row`, `column` | Категории, `maxCells = 1000000`, `correction = false`. `df`, `observed`, `expected`, `minExpected`, `cramersV`, `corrected`. |
| `Stats.mannWhitney` | `value`, `group` | U для группы true, `superiority` и размеры групп. Точный расчёт до 40 наблюдений суммарно. Для больших выборок по умолчанию есть поправка на непрерывность. |
| `Stats.wilcoxon` | `x`, `y` | Знаковые ранги. Возвращает `zeros`, суммы рангов `positive` и `negative`. Точный расчёт до 50 ненулевых разностей. Поправка на непрерывность по умолчанию выключена. |
| `Stats.anova` | `value`, `group` | Однофакторный F-тест. `groups` с метками, размерами и средними, `dfBetween`, `dfWithin`, `sumSquaresBetween`, `sumSquaresWithin`, `etaSquared`. · [Когда разница видна](/foldy/ru/docs/groups-and-ranks.md) |
| `Stats.kruskalWallis` | `value`, `group` | H с поправкой на совпадения, приближение хи-квадрат, `df`. Как и ANOVA, принимает категориальные метки. |
| `Stats.adjustPValues` | Массив вероятностей, `{ method }` | Скорректированные значения для семейства проверок. Возвращает Effect без фрейма. |

В двусторонних тестах Фишера и биномиальном тесте исходы упорядочены по вероятности при нулевой гипотезе. См. [сравнение долей](/foldy/ru/docs/proportions.md). В тестах Манна — Уитни и Уилкоксона `method: "auto"` в указанных пределах выполняет точный условный расчёт по средним рангам. При превышении лимита `"exact"` вернёт ошибку. `"asymptotic"` использует нормальное приближение с учётом совпадений и опциональной поправкой `continuity`. Для двустороннего точного расчёта удваивается меньший хвост с включённой границей, результат ограничен единицей. В тесте Уилкоксона нулевые разности исключаются до ранжирования.

`Stats.adjustPValues(values, { method })` возвращает Effect со скорректированными вероятностями в исходном порядке. Доступны `"holm"`, `"bonferroni"`, `"benjamini-hochberg"` и `"benjamini-yekutieli"`. В [эксперименте с плейлистами](/foldy/ru/docs/groups-and-ranks.md) показан выбор семейства сравнений.

## Регрессия и прогноз

Передайте `response: $ => $.sales` и `predictors: $ => ({ traffic: $.visitors })`. Свободный член включён по умолчанию, его отключает `intercept: false`. Нужны полный ранг, хотя бы один признак и больше наблюдений, чем оцениваемых коэффициентов. Модель хранит выражения признаков и числовые параметры. Её можно использовать после закрытия снимка.

| Метод | Вход | Результат |
| --- | --- | --- |
| `Stats.ols` | `covariance` | `"classical"` по умолчанию или `"HC3"`. `rSquared`, `adjustedRSquared`, `residualStdError`, `residualSumSquares`, классические `fStatistic` и `fPValue` при наличии. |
| `Stats.olsInfluence` | МНК и уникальный `key` | `fit` и локальный фрейм `diagnostics` с `key`, `fitted`, `residual`, `leverage`, `studentized`, `pressResidual` и `cooksDistance`. Неопределённые показатели равны null. |
| `Stats.glm` | `family`, `exposure?` | `"binomial"` с логитом для 0/1 и логических значений, `"poisson"` с логарифмической связью для неотрицательных целых. `hasExposure`, `iterations`, `deviance`, `nullDeviance`, `pearsonChiSquare`. |
| `Stats.contrast` | `fit`, `{ weights, intercept?, nullValue? }` | Линейная комбинация в шкале коэффициентов. Неуказанные веса, вес свободного члена и проверяемое значение равны нулю. Допустимы `confidence` и `alternative`. |
| `Stats.wald` | `fit`, массив ограничений | Общая `statistic`, `reference` (F или хи-квадрат), `df`, `dfResidual` и `pValue`. Каждое ограничение задаётся теми же весами и проверяемым значением, что и контраст. |
| `Stats.estimate` | `fit`, `{ predictors, exposure?, confidence?, interval? }` | `estimate` и `confidenceInterval` в шкале отклика, `linearPredictor` и `linkStandardError`. По умолчанию `"mean"`. Для `"prediction"` нужен классический МНК. |
| `Stats.predict` | `fit`, `frame`, `{ as, predictors?, exposure? }` | Ленивый фрейм с новым столбцом прогнозов. Есть форма `frame.pipe(Stats.predict(fit, options))`. При новой привязке нужны все имена признаков. |

Модели возвращают `family`, `coefficients`, `intercept` (null при отключении), `dfResidual`, `logLikelihood`, `aic` и `bic`. Последние три равны null при нулевой остаточной дисперсии МНК. У каждого коэффициента есть `estimate`, `standardError`, `statistic`, `pValue` и `confidenceInterval`. При нулевой стандартной ошибке статистика и p-значение равны null.

В [МНК](/foldy/ru/docs/regression.md) для вывода используется t-распределение. В [обобщённых моделях](/foldy/ru/docs/generalized-models.md) применяется асимптотическое нормальное приближение в шкале функции связи. Для итеративно перевзвешенного МНК по умолчанию `maxIterations = 100` и `tolerance = 1e-10`. Допуск должен лежать строго между 0 и 1. Уровень доверия при обучении по умолчанию равен 0,95. Если его изменить, контрасты и прогнозы унаследуют новый уровень.

Если [время наблюдения различается](/foldy/ru/docs/generalized-models.md), в пуассоновской модели укажите `exposure`, столбец с положительными числами. Для отдельного прогноза и при новой привязке признаков по умолчанию берётся единица. Для прогноза общего количества передайте `exposure` в исходных единицах. При повторном использовании исходной привязки сохраняется и её экспозиция.

## Диагностика и главные компоненты

| Метод | Вход | Результат |
| --- | --- | --- |
| `Stats.jarqueBera` | Поле или `value` | Нескорректированные `skewness` и `excessKurtosis`. От четырёх строк с положительным разбросом. Асимптотика хи-квадрат с двумя степенями свободы. |
| `Stats.kolmogorovSmirnov` | `value`, `distribution` | Одновыборочный двусторонний асимптотический тест для заданного непрерывного закона. Также `location`, `sign` и `ties`. |
| `Stats.autocorrelation` | `value`, `time`, `lags` | Последовательные числовые метки времени, по умолчанию `step = 1` и `modelDf = 0`. Для лагов от 1 до `lags < n` возвращаются `acf`, `pacf`, `ljungBox`, `df` и допускающее null `pValue`. · [Как выбрать лаг](/foldy/ru/docs/diagnostics/#проверьте-связь-соседних-недель) |
| `Stats.pca` | `columns`, `rowOrder`, `axes`, `maxRows?` | PCA со стандартизацией. По умолчанию `scale.ddof = 1`, `orient.tolerance = 1e-8`. Первая значимая нагрузка положительна. `spectrum` и именованные оси с `eigenvalue` и `loadings`. |
| `Stats.project` | `fit`, `frame`, `{ axes, columns? }` | Ленивый расчёт координат по осям со свободными именами. При новой привязке укажите все имена обучающих признаков. |

См. [проверку остатков](/foldy/ru/docs/diagnostics.md) и [соглашения PCA](/foldy/ru/docs/resampling.md). В тестах используются сохранённые результаты расчётов [SciPy](https://docs.scipy.org/doc/scipy/reference/stats.html) и [statsmodels](https://www.statsmodels.org/stable/regression.html). При работе библиотеки эти пакеты не требуются.

[Зачем здесь магазин пластинок? Введение в практикум Side B](/foldy/ru/docs/side-b.md)

## Полные контракты

[`Stats.Ols`](/foldy/ru/docs/reference/stats/Stats.Ols-model.md) · [`Stats.Glm`](/foldy/ru/docs/reference/stats/Stats.Glm-model.md) · [`Stats.Pca`](/foldy/ru/docs/reference/stats/Stats.Pca-model.md) · [`Stats.fit`](/foldy/ru/docs/reference/stats/Stats.fit.md) · [`StatsError`](/foldy/ru/docs/reference/stats/StatsError.md) · [`Distribution.normal`](/foldy/ru/docs/reference/stats/Distribution.normal.md) · [`Distribution.logNormal`](/foldy/ru/docs/reference/stats/Distribution.logNormal.md) · [`Distribution.uniform`](/foldy/ru/docs/reference/stats/Distribution.uniform.md) · [`Distribution.exponential`](/foldy/ru/docs/reference/stats/Distribution.exponential.md) · [`Distribution.gamma`](/foldy/ru/docs/reference/stats/Distribution.gamma.md) · [`Distribution.beta`](/foldy/ru/docs/reference/stats/Distribution.beta.md) · [`Distribution.weibull`](/foldy/ru/docs/reference/stats/Distribution.weibull.md) · [`Distribution.studentT`](/foldy/ru/docs/reference/stats/Distribution.studentT.md) · [`Distribution.chiSquare`](/foldy/ru/docs/reference/stats/Distribution.chiSquare.md) · [`Distribution.f`](/foldy/ru/docs/reference/stats/Distribution.f.md) · [`Distribution.bernoulli`](/foldy/ru/docs/reference/stats/Distribution.bernoulli.md) · [`Distribution.binomial`](/foldy/ru/docs/reference/stats/Distribution.binomial.md) · [`Distribution.poisson`](/foldy/ru/docs/reference/stats/Distribution.poisson.md) · [`Distribution.geometric`](/foldy/ru/docs/reference/stats/Distribution.geometric.md) · [`Distribution.negativeBinomial`](/foldy/ru/docs/reference/stats/Distribution.negativeBinomial.md) · [`law.cdf`](/foldy/ru/docs/reference/stats/law.cdf.md) · [`law.survival`](/foldy/ru/docs/reference/stats/law.survival.md) · [`law.pdf`](/foldy/ru/docs/reference/stats/law.pdf.md) · [`law.logPdf`](/foldy/ru/docs/reference/stats/law.logPdf.md) · [`law.pmf`](/foldy/ru/docs/reference/stats/law.pmf.md) · [`law.logPmf`](/foldy/ru/docs/reference/stats/law.logPmf.md) · [`law.quantile`](/foldy/ru/docs/reference/stats/law.quantile.md) · [`law.inverseSurvival`](/foldy/ru/docs/reference/stats/law.inverseSurvival.md) · [`law.draw`](/foldy/ru/docs/reference/stats/law.draw.md) · [`law.sample`](/foldy/ru/docs/reference/stats/law.sample.md) · [`Stats.describe`](/foldy/ru/docs/reference/stats/Stats.describe.md) · [`Stats.empirical`](/foldy/ru/docs/reference/stats/Stats.empirical.md) · [`Stats.fitDistribution`](/foldy/ru/docs/reference/stats/Stats.fitDistribution.md) · [`Stats.histogram`](/foldy/ru/docs/reference/stats/Stats.histogram.md) · [`Stats.bootstrapMean`](/foldy/ru/docs/reference/stats/Stats.bootstrapMean.md) · [`Stats.correlation`](/foldy/ru/docs/reference/stats/Stats.correlation.md) · [`Stats.correlationMatrix`](/foldy/ru/docs/reference/stats/Stats.correlationMatrix.md) · [`Stats.covarianceMatrix`](/foldy/ru/docs/reference/stats/Stats.covarianceMatrix.md) · [`Stats.tTest`](/foldy/ru/docs/reference/stats/Stats.tTest.md) · [`Stats.pairedTTest`](/foldy/ru/docs/reference/stats/Stats.pairedTTest.md) · [`Stats.independentTTest`](/foldy/ru/docs/reference/stats/Stats.independentTTest.md) · [`Stats.binomialTest`](/foldy/ru/docs/reference/stats/Stats.binomialTest.md) · [`Stats.fisherExact`](/foldy/ru/docs/reference/stats/Stats.fisherExact.md) · [`Stats.chiSquareTest`](/foldy/ru/docs/reference/stats/Stats.chiSquareTest.md) · [`Stats.mannWhitney`](/foldy/ru/docs/reference/stats/Stats.mannWhitney.md) · [`Stats.wilcoxon`](/foldy/ru/docs/reference/stats/Stats.wilcoxon.md) · [`Stats.anova`](/foldy/ru/docs/reference/stats/Stats.anova.md) · [`Stats.kruskalWallis`](/foldy/ru/docs/reference/stats/Stats.kruskalWallis.md) · [`Stats.adjustPValues`](/foldy/ru/docs/reference/stats/Stats.adjustPValues.md) · [`Stats.ols`](/foldy/ru/docs/reference/stats/Stats.ols.md) · [`Stats.olsInfluence`](/foldy/ru/docs/reference/stats/Stats.olsInfluence.md) · [`Stats.glm`](/foldy/ru/docs/reference/stats/Stats.glm.md) · [`Stats.contrast`](/foldy/ru/docs/reference/stats/Stats.contrast.md) · [`Stats.wald`](/foldy/ru/docs/reference/stats/Stats.wald.md) · [`Stats.estimate`](/foldy/ru/docs/reference/stats/Stats.estimate.md) · [`Stats.predict`](/foldy/ru/docs/reference/stats/Stats.predict.md) · [`Stats.jarqueBera`](/foldy/ru/docs/reference/stats/Stats.jarqueBera.md) · [`Stats.kolmogorovSmirnov`](/foldy/ru/docs/reference/stats/Stats.kolmogorovSmirnov.md) · [`Stats.autocorrelation`](/foldy/ru/docs/reference/stats/Stats.autocorrelation.md) · [`Stats.pca`](/foldy/ru/docs/reference/stats/Stats.pca.md) · [`Stats.project`](/foldy/ru/docs/reference/stats/Stats.project.md)
