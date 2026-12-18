# <img src="packages/www/public/mark.svg" width="32" height="32" alt="" /> Foldy — effective data science.

Открытая экосистема для инженерии данных, научных вычислений и принятия решений. На базе [Effect](https://effect.website/), для людей и ИИ-агентов.

**Типы. Композиция. Воспроизводимость. Реактивность.**

> **До версии 1.0.0 все пакеты Foldy экспериментальны и нестабильны.** API и поведение могут измениться в любой момент без предупреждения.

[Сайт](https://avytheone.github.io/foldy/ru/) · [Документация](https://avytheone.github.io/foldy/ru/docs/) · [Примеры](https://avytheone.github.io/foldy/ru/docs/examples/) · [Справочник API](https://avytheone.github.io/foldy/ru/docs/reference/) · [llms.txt](https://avytheone.github.io/foldy/llms.txt) · [English](README.md)

[Первый запуск](https://avytheone.github.io/foldy/ru/docs/start/) · [Концепции](https://avytheone.github.io/foldy/ru/docs/concepts/) · [Руководства по задачам](https://avytheone.github.io/foldy/ru/docs/guides/) · [Курс Side B](https://avytheone.github.io/foldy/ru/docs/side-b/) · [Сигнатуры и примеры для агентов](https://avytheone.github.io/foldy/api/signatures.json)

| Раздел | Руководство | Пример |
| --- | --- | --- |
| [`@foldy/frame`](#foldyframe) | [Типизированные запросы и потоки](https://avytheone.github.io/foldy/ru/docs/thinking-in-frames/) | [Сгруппировать строки](https://avytheone.github.io/foldy/ru/docs/examples/frame/groups/) |
| [`@foldy/io`](#foldyio) | [CSV и JSON Lines с проверкой схемы](https://avytheone.github.io/foldy/ru/docs/io/) · [Parquet](https://avytheone.github.io/foldy/ru/docs/parquet/) | [Преобразовать JSONL в CSV](https://avytheone.github.io/foldy/ru/docs/examples/io/convert/) |
| [`@foldy/polars`](#foldypolars) | [Нативные запросы к Parquet](https://avytheone.github.io/foldy/ru/docs/polars/) | [Записать итоги в Parquet](https://avytheone.github.io/foldy/ru/docs/examples/polars/write-parquet/) |
| [`@foldy/stats`](#foldystats) | [Распределения, тесты и интервалы](https://avytheone.github.io/foldy/ru/docs/stats-api/) | [Оценить риск дефицита](https://avytheone.github.io/foldy/ru/docs/examples/stats/stock-risk/) |
| [`@foldy/forecast`](#foldyforecast) | [Временные ряды и сезонность](https://avytheone.github.io/foldy/ru/docs/forecast/) | [Сравнить девять моделей](https://avytheone.github.io/foldy/ru/docs/examples/forecast/backtest/) |
| [Модели](#модели) | [Обучение, сохранение и прогноз](https://avytheone.github.io/foldy/ru/docs/fit-and-save/) | [Измерить ошибку прогноза](https://avytheone.github.io/foldy/ru/docs/examples/stats/holdout/) |
| [Effect](#effect) | [Effect Atom и Reactivity](https://avytheone.github.io/foldy/ru/docs/reactivity/) | [Обновить прогноз без переобучения](https://avytheone.github.io/foldy/ru/docs/examples/stats/what-if/) |

## [`@foldy/frame`](packages/frame/README.ru.md)

Для всего запроса достаточно одного импорта из пакета. [`Frame.derive`](https://avytheone.github.io/foldy/ru/docs/reference/frame/Frame.derive/) считает сумму чека, а [`Frame.groupBy`](https://avytheone.github.io/foldy/ru/docs/reference/frame/Frame.groupBy/) группирует продажи по альбомам.

```ts
import { Frame } from "@foldy/frame"
import { Effect } from "effect"

const sales = Frame.fromRows([
  { title: "Relay", units: 2, cents: 1200 },
  { title: "Orbit", units: 1, cents: 1400 },
  { title: "Relay", units: 1, cents: 1200 },
])

const totals = sales.pipe(
  Frame.where($ => $.units.gt(0)),
  Frame.derive($ => ({ revenue: $.units.mul($.cents) })),
  Frame.groupBy($ => ({ title: $.title })),
  Frame.summarize($ => ({ cents: Frame.sum($.revenue) })),
  Frame.orderBy($ => [$.cents.desc()]),
  Frame.collect,
)

console.table(await Effect.runPromise(totals.pipe(Effect.provide(Frame.local))))
```

Выручка за Relay составила 3600 центов, за Orbit — 1400. На каждом шаге TypeScript знает, какие столбцы доступны в запросе.

| Руководство | Возможности · [API](https://avytheone.github.io/foldy/ru/docs/reference/frame/Frame.fromRows/) | Примеры |
| --- | --- | --- |
| [Первый запрос](https://avytheone.github.io/foldy/ru/docs/start/) | Типизированные строки, фильтры, сортировка | [shelf.ts](https://avytheone.github.io/foldy/ru/docs/examples/frame/shelf/) |
| [Выборка](https://avytheone.github.io/foldy/ru/docs/queries/) | Столбцы, пропуски, позиции и метки | [catalog.ts](https://avytheone.github.io/foldy/ru/docs/examples/frame/catalog/) · [indexing.ts](https://avytheone.github.io/foldy/ru/docs/examples/frame/indexing/) |
| [Оптики полей](https://avytheone.github.io/foldy/ru/docs/optics/) | Поля из схемы, повторное использование выборки и изменение подходящих значений | [optics.ts](https://avytheone.github.io/foldy/ru/docs/examples/frame/optics/) |
| [Агрегации](https://avytheone.github.io/foldy/ru/docs/aggregation/) | Группы, взвешенные средние, дисперсия, квантили | [groups.ts](https://avytheone.github.io/foldy/ru/docs/examples/frame/groups/) · [quantile.ts](https://avytheone.github.io/foldy/ru/docs/examples/frame/quantile/) |
| [Соединения и изменения](https://avytheone.github.io/foldy/ru/docs/combine/) | Проверка кратности, объединение, дубли и разности | [join.ts](https://avytheone.github.io/foldy/ru/docs/examples/frame/join/) · [concat.ts](https://avytheone.github.io/foldy/ru/docs/examples/frame/concat/) · [delivery.ts](https://avytheone.github.io/foldy/ru/docs/examples/frame/delivery/) |
| [Окна](https://avytheone.github.io/foldy/ru/docs/window/) | Сдвиг по порядку и максимум по группе | [window.ts](https://avytheone.github.io/foldy/ru/docs/examples/frame/window/) |
| [Форма таблицы](https://avytheone.github.io/foldy/ru/docs/reshape/) | Сводные таблицы и обратное преобразование | [pivot.ts](https://avytheone.github.io/foldy/ru/docs/examples/frame/pivot/) |
| [Точность](https://avytheone.github.io/foldy/ru/docs/arithmetic/) | Float64 и точная рациональная арифметика | [royalties.ts](https://avytheone.github.io/foldy/ru/docs/examples/frame/royalties/) |
| [Снимки](https://avytheone.github.io/foldy/ru/docs/execution/) | Несколько расчётов на одних данных | [snapshot.ts](https://avytheone.github.io/foldy/ru/docs/examples/frame/snapshot/) |
| [Потоки](https://avytheone.github.io/foldy/ru/docs/results/) | Предпросмотр, лимит строк и типизированные ошибки | [stream.ts](https://avytheone.github.io/foldy/ru/docs/examples/frame/stream/) |
| [Адаптеры](https://avytheone.github.io/foldy/ru/docs/adapters/) | Свои исполнители, проверка операций и прав на экспорт | [executors.ts](https://avytheone.github.io/foldy/ru/docs/examples/frame/executors/) · [executor-errors.ts](https://avytheone.github.io/foldy/ru/docs/examples/frame/executor-errors/) |

## [`@foldy/io`](packages/io/README.ru.md)

| Руководство | Возможности · [API](https://avytheone.github.io/foldy/ru/docs/api/#Source.csv) | Примеры |
| --- | --- | --- |
| [CSV](https://avytheone.github.io/foldy/ru/docs/csv/) | Заголовки, кавычки и декодирование через Schema | [csv-report.ts](https://avytheone.github.io/foldy/ru/docs/examples/io/csv-report/) |
| [JSON Lines](https://avytheone.github.io/foldy/ru/docs/io/) | Потоковая проверка с номером записи и строки | [jsonl-report.ts](https://avytheone.github.io/foldy/ru/docs/examples/io/jsonl-report/) |
| [Запись](https://avytheone.github.io/foldy/ru/docs/destinations/) | Кодирование CSV и JSONL в файлы и потоки байтов | [bytes.ts](https://avytheone.github.io/foldy/ru/docs/examples/io/bytes/) · [convert.ts](https://avytheone.github.io/foldy/ru/docs/examples/io/convert/) |
| [Parquet](https://avytheone.github.io/foldy/ru/docs/parquet/) | Объявление входных столбцов и цели записи до выбора исполнителя | [parquet.ts](https://avytheone.github.io/foldy/ru/docs/examples/io/parquet/) |

## [`@foldy/polars`](packages/polars/README.ru.md)

| Руководство | Возможности · [API](https://avytheone.github.io/foldy/ru/docs/api/#Polars.layer) | Примеры |
| --- | --- | --- |
| [Чтение Parquet](https://avytheone.github.io/foldy/ru/docs/polars/) | Фильтры, выбор столбцов и агрегации в Polars | [parquet-report.ts](https://avytheone.github.io/foldy/ru/docs/examples/polars/parquet-report/) |
| [Выгрузка в Parquet](https://avytheone.github.io/foldy/ru/docs/polars/#выберите-исполнителя) | Запись результата в Polars с созданием или заменой файла | [write-parquet.ts](https://avytheone.github.io/foldy/ru/docs/examples/polars/write-parquet/) |
| [Сверка источников](https://avytheone.github.io/foldy/ru/docs/source-parity/) | Один запрос к массиву, CSV, JSONL и Parquet | [source-parity.ts](https://avytheone.github.io/foldy/ru/docs/examples/stats/source-parity/) |

## [`@foldy/stats`](packages/stats/README.ru.md)

| Руководство | Возможности · [API](https://avytheone.github.io/foldy/ru/docs/stats-api/) | Примеры |
| --- | --- | --- |
| [Описательная статистика](https://avytheone.github.io/foldy/ru/docs/stats/) | Квартили, разброс, асимметрия и эксцесс | [pilot.ts](https://avytheone.github.io/foldy/ru/docs/examples/stats/pilot/) |
| [Один расчёт для нескольких выборок](https://avytheone.github.io/foldy/ru/docs/stats/#один-расчёт-для-нескольких-выборок) | Оптики полей в сводке, корреляции и бутстрепе | [offer-prices.ts](https://avytheone.github.io/foldy/ru/docs/examples/stats/offer-prices/) |
| [Распределения](https://avytheone.github.io/foldy/ru/docs/distributions/) | 15 распределений, эмпирическая функция, хвосты и квантили | [stock-risk.ts](https://avytheone.github.io/foldy/ru/docs/examples/stats/stock-risk/) |
| [Подбор распределения](https://avytheone.github.io/foldy/ru/docs/distributions/#сколько-времени-займёт-прослушивание) | Максимальное правдоподобие, AIC и BIC | [listening-time.ts](https://avytheone.github.io/foldy/ru/docs/examples/stats/listening-time/) |
| [Гистограммы](https://avytheone.github.io/foldy/ru/docs/resampling/#посчитайте-доставки-по-интервалам) | Границы интервалов и оба хвоста распределения | [lead-times.ts](https://avytheone.github.io/foldy/ru/docs/examples/stats/lead-times/) |
| [Сравнение средних](https://avytheone.github.io/foldy/ru/docs/mean-tests/) | Одновыборочный, парный t-тест и тест Уэлча, интервалы | [paired-sales.ts](https://avytheone.github.io/foldy/ru/docs/examples/stats/paired-sales/) |
| [Сравнение групп](https://avytheone.github.io/foldy/ru/docs/groups-and-ranks/) | ANOVA, Манн–Уитни, Уилкоксон, Краскел–Уоллис, поправки на множественность | [playlists.ts](https://avytheone.github.io/foldy/ru/docs/examples/stats/playlists/) |
| [Доли](https://avytheone.github.io/foldy/ru/docs/proportions/) | Биномиальный тест, точный тест Фишера и χ² | [invitations.ts](https://avytheone.github.io/foldy/ru/docs/examples/stats/invitations/) |
| [Связи](https://avytheone.github.io/foldy/ru/docs/correlation/) | Пирсон, Спирмен, Кендалл и матрицы ковариаций | [audience.ts](https://avytheone.github.io/foldy/ru/docs/examples/stats/audience/) |
| [Бутстреп](https://avytheone.github.io/foldy/ru/docs/resampling/#сохраните-связь-дней-одной-недели) | Бутстреп по кластерам с фиксированным seed, процентильные интервалы | [weekly-interval.ts](https://avytheone.github.io/foldy/ru/docs/examples/stats/weekly-interval/) |

## Модели

| Руководство | Возможности · [API](https://avytheone.github.io/foldy/ru/docs/api/#Sales.fit) | Примеры |
| --- | --- | --- |
| [Классы моделей](https://avytheone.github.io/foldy/ru/docs/models/) | `Sales.fit()`, `Sales.predict()`, версии `Sales.Fitted` и RMSE на отложенных данных | [sales.ts](https://avytheone.github.io/foldy/ru/docs/examples/stats/sales/) · [holdout.ts](https://avytheone.github.io/foldy/ru/docs/examples/stats/holdout/) |
| [Линейная регрессия](https://avytheone.github.io/foldy/ru/docs/regression/) | `Stats.Ols`, HC3, контрасты, тест Вальда и прогнозные интервалы | [forecast.ts](https://avytheone.github.io/foldy/ru/docs/examples/stats/forecast/) · [traffic.ts](https://avytheone.github.io/foldy/ru/docs/examples/stats/traffic/) |
| [Обобщённые модели](https://avytheone.github.io/foldy/ru/docs/generalized-models/) | `Stats.Glm`, логистическая и пуассоновская регрессии, учёт экспозиции | [count-forecast.ts](https://avytheone.github.io/foldy/ru/docs/examples/stats/count-forecast/) · [booth-hours.ts](https://avytheone.github.io/foldy/ru/docs/examples/stats/booth-hours/) |
| [Главные компоненты](https://avytheone.github.io/foldy/ru/docs/resampling/#сопоставьте-несколько-признаков) | `Stats.Pca`, нагрузки и проекция на главные оси | [release-profile.ts](https://avytheone.github.io/foldy/ru/docs/examples/stats/release-profile/) |
| [Диагностика](https://avytheone.github.io/foldy/ru/docs/diagnostics/) | Расстояние Кука, ACF, PACF и тест Льюнга–Бокса | [weekly-errors.ts](https://avytheone.github.io/foldy/ru/docs/examples/stats/weekly-errors/) |

## [`@foldy/forecast`](packages/forecast/README.ru.md)

| Руководство | Возможности · [API](https://avytheone.github.io/foldy/ru/docs/forecast-api/) | Примеры |
| --- | --- | --- |
| [Заказ на неделю](https://avytheone.github.io/foldy/ru/docs/forecast/) | Среднее, наивный прогноз, дрейф, скользящее среднее и повтор цикла | [relay.ts](https://avytheone.github.io/foldy/ru/docs/examples/forecast/relay/) |
| [Оптики во временном ряду](https://avytheone.github.io/foldy/ru/docs/forecast-api/#Forecast.series) | Одни и те же поля дня и продаж для выборки, сводки и прогноза | [week-11.ts](https://avytheone.github.io/foldy/ru/docs/examples/forecast/week-11/) |
| [Сглаживание](https://avytheone.github.io/foldy/ru/docs/smoothing/) | Уровень, тренд, затухание и сезонность | [components.ts](https://avytheone.github.io/foldy/ru/docs/examples/forecast/components/) |
| [Изменения и ошибки](https://avytheone.github.io/foldy/ru/docs/arima/) | Несезонная ARIMA и автокорреляция ошибок | [changes.ts](https://avytheone.github.io/foldy/ru/docs/examples/forecast/changes/) |
| [Проверка прогноза](https://avytheone.github.io/foldy/ru/docs/backtesting/) | Ошибки по горизонтам и итогам, MAE, RMSE, MASE и покрытие | [backtest.ts](https://avytheone.github.io/foldy/ru/docs/examples/forecast/backtest/) |
| [План закупки](https://avytheone.github.io/foldy/ru/docs/backtesting/) | Интервал для суммы, сохранение модели и подключение через Layer | [next-week.ts](https://avytheone.github.io/foldy/ru/docs/examples/forecast/next-week/) |

## Effect

| Руководство | Возможности · [API](https://avytheone.github.io/foldy/ru/docs/api/#Atom.runtime) | Примеры |
| --- | --- | --- |
| [Слои](https://avytheone.github.io/foldy/ru/docs/layers/) | Подключение источников и исполнителей, обработка ошибок | [layers.ts](https://avytheone.github.io/foldy/ru/docs/examples/frame/layers/) |
| [Effect Atom](https://avytheone.github.io/foldy/ru/docs/reactivity/) | Пересчёт прогноза без переобучения через `Sales.Current` | [what-if.ts](https://avytheone.github.io/foldy/ru/docs/examples/stats/what-if/) |
| [Reactivity](https://avytheone.github.io/foldy/ru/docs/reactivity/#обновляйте-результат-после-успешной-записи) | Обновление запросов по ключу после записи | [live-stock.ts](https://avytheone.github.io/foldy/ru/docs/examples/frame/live-stock/) |
| [Композиция](https://avytheone.github.io/foldy/ru/docs/order/) | Соединение, вычисляемые столбцы и итоги в одном запросе | [restock.ts](https://avytheone.github.io/foldy/ru/docs/examples/frame/restock/) |

## Запустите локально

У всех библиотек Foldy общая версия. Серия `0.0.*` предназначена для локальных сборок. В npm первой выйдет версия `0.1.0`.

Пакеты Foldy будут выходить с префиксом [`@foldy`](https://www.npmjs.com/org/foldy). Пакет с именем `foldy` принадлежит другому проекту.

Пока запускайте примеры из репозитория. Установите Git и [Bun](https://bun.sh/), затем выполните команды в терминале. Bun подключит `@foldy/frame` и остальные пакеты локально.

```sh
git clone https://github.com/avytheone/foldy.git
cd foldy
bun install --frozen-lockfile
bun packages/frame/examples/groups.ts
bun packages/stats/examples/stock-risk.ts
bun packages/stats/examples/sales.ts
bun packages/stats/examples/what-if.ts
bun packages/forecast/examples/backtest.ts
bun packages/frame/examples/live-stock.ts
```

## В планах

`@foldy/features` для подготовки признаков, `@foldy/ml` для машинного обучения, `@foldy/bayes` для байесовского вывода и `@foldy/causal` для причинного анализа.

## Практикум в магазине пластинок

[Познакомьтесь с Side B и выберите задачу](https://avytheone.github.io/foldy/ru/docs/side-b/). Пройдите пять частей последовательно или откройте отдельный урок. В каждом есть исходные данные и код для запуска.

[Проверьте остатки](https://avytheone.github.io/foldy/ru/docs/start/), [рассчитайте стоимость заказа](https://avytheone.github.io/foldy/ru/docs/order/), [оцените результаты эксперимента](https://avytheone.github.io/foldy/ru/docs/stats/) и [спрогнозируйте продажи на неделю](https://avytheone.github.io/foldy/ru/docs/forecast/).

[Как участвовать в разработке](CONTRIBUTING.ru.md) · [Сборка сайта](packages/www/README.ru.md) · [Лицензия MIT](LICENSE)
