# Foldy — effective data science

Foldy — библиотеки для анализа данных на TypeScript и Effect. Пишите типизированные запросы к CSV и Parquet, проверяйте гипотезы и прогнозируйте спрос.

[Первые шаги](/foldy/ru/docs/start.md) · [Зачем нужен Foldy](/foldy/ru/docs/why-foldy.md)

## Установка из npm

Экспериментальная публичная версия. До 1.0 возможны несовместимые изменения.

Версии пакетов Foldy в одном проекте должны совпадать.

[Что в выпуске](https://github.com/avytheone/foldy/releases/tag/v0.1.0)

```sh
npm init --yes
npm pkg set type=module
npm install --save-exact effect@4.2.1 @foldy/frame@0.1.0
npm install --save-exact @foldy/stats@0.1.0 @foldy/forecast@0.1.0
```

Выполните команды выше в пустой папке. Сохраните каждую программу в отдельном файле в этой папке и запустите с помощью Node.js 24 или Bun. Данные в примерах вымышлены.

## Запросы · Сколько визитов за этот час?

Каждый столбик показывает визиты за час в один из дней недели. Выберите час, и Foldy сложит семь значений, отмеченных точками.

```ts
import { Frame } from "@foldy/frame"
import { Effect } from "effect"

const visits = [
  42, 26, 15, 11, 12, 21, 48, 85, 128, 162, 175, 149,
  123, 108, 116, 128, 169, 210, 248, 229, 193, 139, 91, 62,
]
const week = [90, 100, 95, 105, 120, 80, 70]
const traffic = Frame.fromRows(week.flatMap((percent, day) =>
  visits.map((n, hour) => ({
    day, hour, count: Math.round(n * percent / 100),
  })),
))

const byHour = (hour: number) => traffic.pipe(
  Frame.where($ => $.hour.eq(hour)),
  Frame.summarize($ => ({ visits: Frame.sum($.count) })),
  Frame.collect,
  Effect.provide(Frame.local),
)

const hour = 18
const [total] = await Effect.runPromise(byHour(hour))
console.log(total?.visits)
```

```json
1637
```

Фильтр `where` оставляет 7 из 168 строк. После `summarize` TypeScript видит только `visits: number | null`. Задайте в коде `hour = 24`. Выборка будет пустой, и `sum` вернёт `null`.

[Как группировать строки](/foldy/ru/docs/group-report.md) · [`Frame.where`](/foldy/ru/docs/reference/frame/Frame.where.md)

## Статистика · Как часто ответ опаздывает?

Предположим, время ответа распределено нормально, со средним 200 мс и стандартным отклонением 30 мс. Заштрихованная площадь показывает вероятность превысить выбранный порог.

```ts
import { Distribution } from "@foldy/stats"
import { Effect } from "effect"

const mean = 200
const stdDev = 30
const latency = await Effect.runPromise(
  Distribution.normal({ mean, stdDev }),
)

const ms = 225
const probability = latency.survival(ms)
console.log(Number((100 * probability).toFixed(2)))
```

```json
20.23
```

Для расчёта берём переднюю кривую. У остальных меньше разброс. В вероятность входит весь хвост, в том числе за краем графика.

[Как устроены распределения](/foldy/ru/docs/distributions.md) · [`Distribution.normal`](/foldy/ru/docs/reference/stats/Distribution.normal.md)

## Модели · Сколько займёт передача?

Точки — девять замеров. Оранжевая линия показывает оценку среднего времени передачи для пяти клиентов. Выберите размер файла, чтобы переместить ромб по линии.

```ts
import { Frame } from "@foldy/frame"
import { Stats } from "@foldy/stats"
import { Effect } from "effect"

const timings = Frame.fromRows([
  { kb: 100, clients: 1, ms: 42 }, { kb: 100, clients: 5, ms: 63 },
  { kb: 100, clients: 9, ms: 97 }, { kb: 300, clients: 1, ms: 62 },
  { kb: 300, clients: 5, ms: 138 }, { kb: 300, clients: 9, ms: 205 },
  { kb: 500, clients: 1, ms: 87 }, { kb: 500, clients: 5, ms: 213 },
  { kb: 500, clients: 9, ms: 348 },
])

const fit = await Effect.runPromise(timings.pipe(
  Stats.ols({
    response: $ => $.ms,
    predictors: $ => ({ kb: $.kb, load: $.kb.mul($.clients) }),
  }),
  Effect.provide(Frame.local),
))

const estimate = (kb: number, clients: number) =>
  Stats.estimate(fit, { predictors: { kb, load: kb * clients } })

const kb = 360
const point = await Effect.runPromise(estimate(kb, 5))
console.log(Math.round(point.estimate))
```

```json
162
```

Второй признак — произведение размера на число клиентов. Так модель учитывает, что время на дополнительный килобайт зависит от нагрузки. Отдельная передача может занять больше времени, чем в среднем.

[Как сохранить модель](/foldy/ru/docs/fit-and-save.md) · [`Stats.ols`](/foldy/ru/docs/reference/stats/Stats.ols.md)

## Прогнозы · Сколько заказов ждать?

Есть данные о заказах за 25 дней. Модель Drift начинает с последнего значения и на каждом шаге прибавляет среднее изменение за день. Выберите день в будущем, чтобы увидеть оценку и 80%-й прогнозный интервал.

```ts
import { Frame } from "@foldy/frame"
import { Forecast } from "@foldy/forecast"
import { Effect, Schema } from "effect"

const orders = [
  38, 46, 54, 49, 46, 51, 60, 54, 53, 56, 64, 69, 65,
  58, 66, 63, 69, 78, 88, 84, 71, 77, 82, 91, 93,
]
const history = Frame.fromRows(orders.map((count, day) => ({ day, count })))

class Demand extends Forecast.Drift("Demand", {
  version: 1,
  requires: { day: Schema.Int, count: Schema.Int },
  time: $ => $.day,
  value: $ => $.count,
}) {}

const demand = await Effect.runPromise(
  Demand.fit(history).pipe(Effect.provide(Frame.local)),
)
const predict = (horizon: number) => demand.predict({
  horizon, confidence: 0.8,
}).pipe(Effect.flatMap(Frame.collect), Effect.provide(Frame.local))

const horizon = 7
const days = await Effect.runPromise(predict(horizon))
const { prediction, lower, upper } = days[horizon - 1]!
console.log([prediction, lower, upper].map(
  n => n === null ? null : Math.round(n),
))
```

```json
[109,84,134]
```

Для наглядности мы округлили прогноз на один день и обе границы интервала. Чтобы проверить покрытие на прошлых данных, берите исходные `lower` и `upper`.

[Как проверить прогноз на истории](/foldy/ru/docs/evaluate-forecast.md) · [`Forecast.Drift`](/foldy/ru/docs/reference/forecast/Forecast.Drift.md)

## Четыре источника, один запрос

Посчитаем по дням долю чеков, в которых больше пяти пластинок. Все четыре источника дают один и тот же тип строки.

```ts
type Row = {
  shop: string
  week: string
  day: string
  units: number | null
}
```

- [Массив](/foldy/ru/docs/thinking-in-frames.md) — `Frame.fromRows` → `Frame.local`. `Frame<Row, never, never>`. В тесте передайте массив объектов. Без схемы Foldy доверяет их типу. Такой источник не добавляет ошибок декодирования и не требует сервисов.
- [CSV](/foldy/ru/docs/csv.md) — `Source.csv` → `Frame.local`. `Frame<Row, SourceError | RecordError, FileSystem.FileSystem>`. Передайте сервис файловой системы. Здесь Effect Schema читает из ячейки число или null. Если значение не подходит, RecordError укажет источник и номер записи.
- [JSON Lines](/foldy/ru/docs/io.md) — `Source.jsonl` → `Frame.local`. `Frame<Row, SourceError | RecordError, FileSystem.FileSystem>`. Сервис файловой системы читает файл, в каждой строке которого одно значение JSON. В поле units схема принимает числа и null. Число в кавычках проверку не пройдёт.
- [Parquet](/foldy/ru/docs/polars.md) — `Parquet.scan` → `Polars.layerReadOnly`. `Frame<Row, never, never>`. Сверьте типы и пропуски перед чтением. Оба параметра never относятся только к источнику. У самого Polars возможны ошибки открытия файла и выполнения плана.

[Сверить результаты](/foldy/ru/docs/source-parity.md)

## Две цены на одну пластинку?

Левое соединение сохраняет альбомы без цены. Условие many-to-one проверяет уникальность справа. Две цены для Relay дают ошибку DataViolation (duplicate-join-key).

[Сравнить три прайса](/foldy/ru/docs/examples/frame/join.md)

## От оценки к решению

### Хватит ли восьми?

В среднем за смену спрашивают 6 пластинок. При запасе в 8 штук и пуассоновском спросе риск дефицита — 15,3 %.

[Подобрать запас](/foldy/ru/docs/distributions.md)

### Убрать полку?

Чтобы заменить полку, кабина прослушивания должна добавить больше двух продаж за смену. По 12 парам смен прирост в среднем равен двум. 95%-й доверительный интервал от 0,59 до 3,41 включает порог.

[Изменить порог окупаемости](/foldy/ru/docs/mean-tests.md)

### Какой прогноз точнее?

На семи неделях проверили девять моделей. По дням наименьшая средняя абсолютная ошибка у Holt–Winters, по недельным суммам — у ARIMA. Для закупки на неделю важна сумма.

[Сравнить на прошлых заказах](/foldy/ru/docs/backtesting.md)

## Измените цену

Обучите модель на шести сменах. Effect Atom обновит прогноз при изменении исходных данных. Сам по себе прогноз не доказывает причинную связь.

Схема Sales.Fitted позволяет сохранить версию и параметры модели в JSON. Восстановите модель в Sales.Current и задайте цену 20. Для 25 и 35 посетителей прогнозы останутся прежними — 6,04 и 8,29. [sales.ts](/foldy/ru/docs/examples/stats/sales.md)

[Прогноз на смену](/foldy/ru/docs/examples/stats/what-if.md) · [Сохранить модель](/foldy/ru/docs/fit-and-save.md)

## Что подключить

Для массивов и потоков хватит `@foldy/frame` и `effect`. Для сортировки может понадобиться весь вход. При построении профиля хранятся разные значения каждого выбранного столбца. При обучении выборка хранится в памяти.

[Как задать лимиты](/foldy/ru/docs/large-inputs.md) · [Сравнить с pandas, Polars и SQL](/foldy/ru/docs/other-dataframes.md)

- [`@foldy/frame`](/foldy/ru/docs/thinking-in-frames.md) — Составляйте типизированные запросы, соединяйте таблицы, сравнивайте снимки и читайте результат потоком. [Оконные функции](/foldy/ru/docs/examples/frame/window.md)
- [`@foldy/io`](/foldy/ru/docs/io.md) — Проверяйте CSV и JSON Lines с помощью Effect Schema. Описывайте чтение и запись Parquet. [Конвертация файлов](/foldy/ru/docs/examples/io/convert.md)
- [`@foldy/polars`](/foldy/ru/docs/polars.md) — Выполняйте поддерживаемые запросы к локальным файлам Parquet на движке Polars. [Запись Parquet](/foldy/ru/docs/examples/polars/write-parquet.md)
- [`@foldy/quality`](/foldy/ru/docs/quality.md) — Считайте пропуски и повторы, сравнивайте профили и задавайте правила приёмки данных. [Проверка каталога](/foldy/ru/docs/examples/quality/catalog.md)
- [`@foldy/stats`](/foldy/ru/docs/statistical-computations.md) — Описывайте выборки, проверяйте гипотезы, вычисляйте доверительные интервалы и стройте модели регрессии. [Проверка модели](/foldy/ru/docs/examples/stats/holdout.md)
- [`@foldy/forecast`](/foldy/ru/docs/evaluate-forecast.md) — Стройте прогнозы для регулярных временных рядов. Сравнивайте девять методов на прошлых данных. [Сравнение прогнозов](/foldy/ru/docs/examples/forecast/backtest.md)

## Изучить Foldy

- [Первые шаги](/foldy/ru/docs/start.md) — Установите Foldy из npm и получите первые две строки.
- [Концепции](/foldy/ru/docs/concepts.md) — Проследите путь строки от источника до результата. Узнайте, как меняются типы, кто выполняет план и в какой момент возникают ошибки.
- [Руководства](/foldy/ru/docs/guides.md) — Выберите задачу. В каждом руководстве есть входные данные, код и способ проверить результат.
- [Курс Side B](/foldy/ru/docs/side-b.md) — Управляйте магазином пластинок. Рассчитайте заказ, оцените результат эксперимента и составьте прогноз по дневным продажам.
- [Справочник API](/foldy/ru/docs/reference.md) — Найдите операцию, тип или ошибку по имени. Сравните похожие методы и проверьте требования исполнителей.
- [Примеры](/foldy/ru/docs/examples.md) — Найдите готовую программу на TypeScript по пакету, методу или вопросу.

- [llms.txt](/foldy/llms.txt)
- [API index](/foldy/api/index.json)
- [TypeScript](/foldy/api/signatures.json)
