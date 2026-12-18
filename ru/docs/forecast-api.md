# Справочник Forecast

Импортируйте `Forecast` из `@foldy/forecast`, а `StatsError` из `@foldy/stats`. Начните с [недели в Side B](/foldy/ru/docs/forecast.md) или откройте [общий справочник Foldy](/foldy/ru/docs/api.md).

[Открыть интерактивный пример](/foldy/ru/docs/forecast-api/#demo-api-search)

**Как выбрать модель?** Нужна история одного показателя с равными промежутками между замерами. Сначала [повторите последний замер или прошлую неделю](/foldy/ru/docs/forecast.md). При случайных всплесках попробуйте [скользящее среднее](/foldy/ru/docs/forecast/#с-чем-сравнивать-модель), при устойчивом росте и недельном ритме — [сглаживание с трендом и сезонностью](/foldy/ru/docs/smoothing.md). Если после всплеска нагрузка спадает постепенно, проверьте [авторегрессию](/foldy/ru/docs/arima.md). Сравните промахи [на одинаковых датах](/foldy/ru/docs/backtesting.md).

## Объявите один регулярный ряд

Запишите `class Demand extends Forecast.HoltWinters(id, options) {}`. Каждый конструктор принимает уникальный непустой строковый идентификатор и параметры. Обязательны `version` (целое положительное число), `requires` (схемы декодированных полей), `time` и `value`. Дополнительно можно указать `step` (положительное число, по умолчанию 1) и `maxRows`. Пропущенная ячейка останавливает обучение и проверку на истории. При смене единиц или смысла модели увеличивайте версию.

| Конструктор | Дополнительные параметры | Прогноз и минимум истории |
| --- | --- | --- |
| `Forecast.series` | `{ requires, time, value, step?, maxRows? }` | Общие числовые поля и функции чтения для нескольких моделей. [Оптики](/foldy/ru/docs/examples/forecast/week-11.md) · [Функции](/foldy/ru/docs/examples/forecast/relay.md) |
| `Forecast.Mean` | Нет | Среднее за всю историю. Хотя бы одна строка. |
| `Forecast.Naive` | Нет | Последнее наблюдение. Хотя бы одна строка. |
| `Forecast.Drift` | Нет | Последнее наблюдение плюс средний прирост за шаг, умноженный на горизонт. От двух строк. |
| `Forecast.MovingAverage` | `window` | Фиксированное среднее последних `window` строк. Длина окна целая положительная, нужно полное окно. · [Как выбрать окно](/foldy/ru/docs/forecast/#с-чем-сравнивать-модель) |
| `Forecast.SeasonalNaive` | `period` | Повтор последнего цикла. Период целый, не меньше двух. Нужен полный цикл. |
| `Forecast.Ses` | `alpha?` | Простое экспоненциальное сглаживание с начальным уровнем по первому значению. От двух строк. · [Вес свежего замера](/foldy/ru/docs/smoothing.md) |
| `Forecast.Holt` | `alpha?, beta?, damping?` | Уровень и тренд. Начальные значения — второе наблюдение и первая разность. От трёх строк. |
| `Forecast.HoltWinters` | `period, alpha?, beta?, gamma?, damping?` | Аддитивная сезонность, уровень и тренд. От `2 × period + 1` строк. [components.ts](/foldy/ru/docs/examples/forecast/components.md) · [Когда важен цикл](/foldy/ru/docs/smoothing/#добавьте-повторяющийся-цикл) |
| `Forecast.Arima` | `order: [p, d, q], constant?` | Несезонная модель, условный метод наименьших квадратов. От `d + 2p + q + Number(constant) + 1` строк. [changes.ts](/foldy/ru/docs/examples/forecast/changes.md) · [Что означают три числа](/foldy/ru/docs/arima/#прочитайте-три-числа) |

## Оптики и функции чтения

У всех девяти конструкторов параметры ряда такие же, как у `Forecast.series`. В `time` и `value` можно передать [оптику числового поля](/foldy/ru/docs/optics.md). Например, `const daily = Forecast.series({ requires: Sale.fields, time: day, value: copies })` сохраняет оба поля. Передайте `daily.value` в `Stats.describe` или ограничьте период обучения через `daily.time.when(t => t.lte(70))`. [Пример с прогнозом на 11-ю неделю](/foldy/ru/docs/examples/forecast/week-11.md).

Можно сочетать поля и вычисления, например `time: day, value: $ => $.copies.mul(2)`. Каждое поле должно подходить по имени и декодированному типу к столбцу в `requires`. Если в исходной схеме есть лишние столбцы, перечислите в `requires` только нужные. Формы `copies`, `copies.read` и `$ => $.copies` дают одинаковую привязку столбца в снимке модели.

Для явной типизации обоих вариантов подходит `SeriesInput<typeof Sale.fields>`. Запись `satisfies SeriesInput<typeof Sale.fields>` сохраняет конкретные типы оптик. У `SeriesOptions<C>` оба селектора по-прежнему можно вызывать как функции.

## Обучение, сохранение и прогноз

Имя `Demand` вы выбираете сами. Переменная `model` содержит обученную модель типа `typeof Demand.Fitted.Type`. В ней доступны `n`, `step`, `lastTime`, `residualStdError` и параметры `parameters`. Поле `parameters.method` позволяет различать методы.

| Имя | Вход | Результат |
| --- | --- | --- |
| `Forecast.fit` | `frame, Demand` или `Demand` в конвейере | Тот же Effect, что и у `Demand.fit(frame)`. |
| `Demand.fit` | `frame` | Effect с независимой обученной моделью. Также `frame.pipe(Demand.fit)`. |
| `Demand.Current` | — | Активная модель, подключённая через Layer или `Effect.provideService`. Обучение оставляет её прежней. |
| `Demand.Fitted` | — | Кодек Effect Schema. Для JSON используйте `Schema.fromJsonString(Demand.Fitted)`. [next-week.ts](/foldy/ru/docs/examples/forecast/next-week.md) |
| `Demand.predict` | `{ horizon, confidence? }` | Effect с локальным `Frame<Prediction>` через `Demand.Current`. Для явной модели вызовите `model.predict(options)`. Прочитайте строки через `Frame.collect` с `Frame.local`. |
| `model.total` | Те же параметры | Effect с `ForecastTotal` и интервалом для суммы за весь горизонт. |
| `Demand.total` | Те же параметры | Сумма через `Demand.Current`. |

Горизонт `horizon` — целое положительное число. Уровень `confidence` строго между 0 и 1, по умолчанию 0,95. В каждой строке есть `time`, номер шага `horizon` от единицы, `prediction`, `confidence`, `stdError`, `lower` и `upper`. У суммы вместо `time` есть `startTime` и `endTime`. Первый будущий ключ равен `lastTime + step`. Обученной модели для прогноза уже не нужны исходные данные и исполнитель.

Снимок `foldy/forecast/1` содержит состояние модели, идентификатор, версию, шаг и отпечаток выражений и настроек метода. Некоторые методы сохраняют последние наблюдения или инновации. Обращайтесь со снимком как с данными. Кодек проверяет совместимость, размерности и числовые ограничения. Происхождение данных он подтвердить не может. Несовместимый снимок даёт `SchemaError`.

## Проверка по времени

[Повторите заказы](/foldy/ru/docs/backtesting.md) с помощью [полного примера](/foldy/ru/docs/examples/forecast/backtest.md). Укажите `initial` (число строк до первой точки прогноза) и `horizon`. Дополнительно доступны `stride` (сдвиг в строках, по умолчанию 1), `window` (сколько последних строк брать в каждой точке, не больше `initial`), `scalePeriod` (лаг для MASE, по умолчанию 1), `confidence` и `maxPredictions`. Для счётчиков нужны целые положительные числа. Без окна обучающая выборка растёт. Учитываются только полные горизонты.

| Имя | Вход | Результат |
| --- | --- | --- |
| `Forecast.backtest` | `frame, Demand, options` или `Demand, options` в конвейере | Effect с отчётом `Backtest`. Одно чтение, независимое обучение в каждой точке прогноза. |
| `Demand.backtest` | `frame, options` | Тот же отчёт. Активная модель не нужна. |

`folds` — число точек прогноза. В `predictions` по строке на точку и шаг, а в `totals` по строке на точку. В обоих локальных фреймах есть `origin`, `trainSize`, `actual` и `error` (факт минус прогноз). В `metrics`, `byHorizon` и `totalMetrics` есть число наблюдений, MAE, RMSE, средняя ошибка со знаком (`bias`), число интервалов и доля попаданий. Без интервалов доля равна `null`. Для отдельных прогнозов есть также `mase` — среднее `scaledAbsoluteError`. Если в обучающем окне делитель нулевой или отсутствует, этот показатель равен `null`.

## Оценивание и ограничения

- При [сглаживании](/foldy/ru/docs/smoothing.md) веса лежат от 0 до 1. `alpha` обновляет уровень, `beta` — вес тренда в формуле Хольта (бета со звёздочкой), `gamma` — вес сезонной инновации. Действует условие `alpha + gamma ≤ 1`. Затухание в (0, 1], по умолчанию 1. Метод Хольта — Уинтерса оценивает тренд по средним двух циклов, а затем усредняет отклонения от тренда для каждой позиции. Для свободных весов детерминированный локальный поиск минимизирует сумму квадратов ошибок на один шаг после инициализации.
- Для [ARIMA](/foldy/ru/docs/arima.md) нужны неотрицательные целые порядки с `p + q ≤ 12` и `d` от 0 до 2. Константа включена по умолчанию для `d = 0`, доступна для `d = 1` и исключена для `d = 2`. Члены MA входят со знаком плюс. Для чистой авторегрессии используется стационарное решение метода наименьших квадратов, если оно есть. В остальных случаях поиск идёт по коэффициентам отражения. Возможны локальные минимумы. Порядок задаётся вручную.
- Интервалы предполагают независимые нормальные инновации с постоянной дисперсией. Для двух средних и дрейфа учитывается неопределённость оценки среднего или прироста. Сглаживание использует корень из среднего квадрата инноваций после инициализации. ARIMA учитывает оставшиеся степени свободы после начальных наблюдений и оценки параметров. В обоих случаях параметры для прогноза считаются фиксированными. Для суммы Foldy складывает отклики на каждую инновацию до возведения в квадрат. Если нет остаточных степеней свободы, масштаб и границы равны `null`. Округление и отсечение не применяются.
- Исполнитель вычисляет выбранные выражения в арифметике Float64. Обучение и проверка собирают выбранные строки в памяти. Проверка также хранит `folds × horizon` прогнозов. Превышение `maxRows` даёт `OutputLimitExceeded`. Превышение `maxPredictions` останавливает работу до обучения на окнах. Ошибки параметров, наблюдений, недостатка данных, числового диапазона и обучения передаются через `StatsError`. Тип Effect сохраняет ошибки и зависимости источника. Подробнее в [главе о выполнении](/foldy/ru/docs/results.md).

[Зачем здесь магазин пластинок? Введение в практикум Side B](/foldy/ru/docs/side-b.md)

## Полные контракты

[`Forecast.series`](/foldy/ru/docs/reference/forecast/Forecast.series.md) · [`Forecast.Mean`](/foldy/ru/docs/reference/forecast/Forecast.Mean.md) · [`Forecast.Naive`](/foldy/ru/docs/reference/forecast/Forecast.Naive.md) · [`Forecast.Drift`](/foldy/ru/docs/reference/forecast/Forecast.Drift.md) · [`Forecast.MovingAverage`](/foldy/ru/docs/reference/forecast/Forecast.MovingAverage.md) · [`Forecast.SeasonalNaive`](/foldy/ru/docs/reference/forecast/Forecast.SeasonalNaive.md) · [`Forecast.Ses`](/foldy/ru/docs/reference/forecast/Forecast.Ses.md) · [`Forecast.Holt`](/foldy/ru/docs/reference/forecast/Forecast.Holt.md) · [`Forecast.HoltWinters`](/foldy/ru/docs/reference/forecast/Forecast.HoltWinters.md) · [`Forecast.Arima`](/foldy/ru/docs/reference/forecast/Forecast.Arima.md) · [`Forecast.fit`](/foldy/ru/docs/reference/forecast/Forecast.fit.md) · [`Forecast.backtest`](/foldy/ru/docs/reference/forecast/Forecast.backtest.md)
