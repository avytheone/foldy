# <img src="packages/www/public/mark.svg" width="32" height="32" alt="" /> Foldy — effective data science.

Foldy — библиотеки для анализа данных на TypeScript и [Effect](https://effect.website/). Пишите типизированные запросы к CSV и Parquet, проверяйте гипотезы и прогнозируйте спрос.

[Сайт](https://avytheone.github.io/foldy/ru/) · [Первые шаги](https://avytheone.github.io/foldy/ru/docs/start/) · [Руководства](https://avytheone.github.io/foldy/ru/docs/guides/) · [API](https://avytheone.github.io/foldy/ru/docs/reference/) · [Примеры](https://avytheone.github.io/foldy/ru/docs/examples/) · [English](README.md)

> **Экспериментальная публичная версия. До 1.0 возможны несовместимые изменения.** [Что в версии 0.1.0](releases/0.1.0.ru.md) · [CI](https://github.com/avytheone/foldy/actions/workflows/ci.yml)

```sh
npm install --save-exact effect@4.2.1 @foldy/frame@0.1.0
```

Сохраните запрос ниже как `main.ts` в проекте с ESM. Выполните `node main.ts` на Node.js 24 или `bun main.ts`.

<a href="https://avytheone.github.io/foldy/ru/">
  <picture>
    <source media="(max-width: 760px)" srcset="packages/www/public/foldy-compact.png">
    <img alt="Четыре интерактивных примера. Визиты по часам, вероятность долгого ответа, модель регрессии и прогноз заказов по дням." src="packages/www/public/foldy-gallery.png">
  </picture>
</a>

## Какие запросы считать медленными?

По каждому маршруту посчитаем запросы и найдём долю тех, что заняли больше 200 мс. У одного запроса время неизвестно. Считать его быстрым?

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const requests = Frame.fromRows([
  { route: "/cart", ms: 175 },
  { route: "/cart", ms: 240 },
  { route: "/cart", ms: null },
  { route: "/pay", ms: 320 },
])

const report = requests.pipe(
  Frame.groupBy($ => ({ route: $.route })),
  Frame.summarize($ => ({
    requests: Frame.count(),
    slow: Frame.share($.ms.gt(200)),
  })),
  Frame.orderBy($ => [$.route.asc()]),
  Frame.collect,
  Effect.provide(Frame.local),
)

console.log(JSON.stringify(await Effect.runPromise(report)))
```

```json
[
  {"route":"/cart","requests":3,"slow":0.5},
  {"route":"/pay","requests":1,"slow":1}
]
```

**Три запроса, два замера.** [`Frame.count`](https://avytheone.github.io/foldy/ru/docs/reference/frame/Frame.count/) учитывает все три обращения к корзине. [`Frame.share`](https://avytheone.github.io/foldy/ru/docs/reference/frame/Frame.share/) пропускает сравнение с неизвестным результатом. Из двух запросов с замером медленным оказался один.

TypeScript выводит типы столбцов после каждого шага. В типе [плана запроса](https://avytheone.github.io/foldy/ru/docs/thinking-in-frames/) сохраняются ошибки источника и требования к сервисам. План выполняется при запуске Effect.

## Запустите локально

Команда выше устанавливает [`@foldy/frame`](https://www.npmjs.com/package/@foldy/frame) и Effect. Имя `foldy` без префикса в npm принадлежит другому проекту. Версии пакетов Foldy в одном проекте должны совпадать.

Для запуска примеров из `packages/` понадобятся Git и [Bun](https://bun.sh/). Скачайте исходники версии 0.1.0.

```sh
git clone --branch v0.1.0 --depth 1 https://github.com/avytheone/foldy.git
cd foldy
bun install --frozen-lockfile
bun packages/frame/examples/shelf.ts
```

Сначала появится Relay (1), затем Orbit (2).

## Выберите пакет

| Пакет | Что можно сделать | С чего начать |
| --- | --- | --- |
| [`@foldy/frame`](packages/frame/README.ru.md) | Соединять таблицы, применять оконные функции, сравнивать снимки и читать результат потоком. | [Обнаружить дубликат ключа](https://avytheone.github.io/foldy/ru/docs/join-tables/) |
| [`@foldy/io`](packages/io/README.ru.md) | Проверять CSV и JSON Lines, описывать чтение и запись Parquet. | [Прочитать CSV](https://avytheone.github.io/foldy/ru/docs/csv/) |
| [`@foldy/polars`](packages/polars/README.ru.md) | Выполнять поддерживаемые запросы и записывать Parquet на нативном движке. | [Проверить миграцию](https://avytheone.github.io/foldy/ru/docs/source-parity/) |
| [`@foldy/quality`](packages/quality/README.ru.md) | Проверять пропуски и повторы, сравнивать профили. | [Задать правила приёмки](https://avytheone.github.io/foldy/ru/docs/quality/) |
| [`@foldy/stats`](packages/stats/README.ru.md) | Сравнивать выборки, оценивать неопределённость и обучать модели для приложения. | [Обучить и восстановить модель](https://avytheone.github.io/foldy/ru/docs/fit-and-save/) |
| [`@foldy/forecast`](packages/forecast/README.ru.md) | Строить прогнозы по регулярному ряду и сравнивать девять методов на одних датах. | [Оценить прогноз](https://avytheone.github.io/foldy/ru/docs/evaluate-forecast/) |

Подключите [Effect Atom](https://avytheone.github.io/foldy/ru/docs/reactivity/), чтобы обновлять отчёт после записи или пересчитывать прогноз без переобучения. Если вы работали с pandas или Polars, начните со [сравнения подходов](https://avytheone.github.io/foldy/ru/docs/other-dataframes/).

<details>
<summary>Программы из репозитория по задачам</summary>

### [`@foldy/frame`](packages/frame/README.ru.md)

- **Выбор и изменение строк** [shelf.ts](https://avytheone.github.io/foldy/ru/docs/examples/frame/shelf/) · [catalog.ts](https://avytheone.github.io/foldy/ru/docs/examples/frame/catalog/) · [preparation.ts](https://avytheone.github.io/foldy/ru/docs/examples/frame/preparation/) · [indexing.ts](https://avytheone.github.io/foldy/ru/docs/examples/frame/indexing/) · [optics.ts](https://avytheone.github.io/foldy/ru/docs/examples/frame/optics/)
- **Объединение и сравнение** [join.ts](https://avytheone.github.io/foldy/ru/docs/examples/frame/join/) · [restock.ts](https://avytheone.github.io/foldy/ru/docs/examples/frame/restock/) · [concat.ts](https://avytheone.github.io/foldy/ru/docs/examples/frame/concat/) · [delivery.ts](https://avytheone.github.io/foldy/ru/docs/examples/frame/delivery/)
- **Поиск пары** [filter-joins.ts](https://avytheone.github.io/foldy/ru/docs/examples/frame/filter-joins/) · [outer-reconciliation.ts](https://avytheone.github.io/foldy/ru/docs/examples/frame/outer-reconciliation/) · [prices-at-sale.ts](https://avytheone.github.io/foldy/ru/docs/examples/quality/prices-at-sale/)
- **Сводки и форма таблицы** [groups.ts](https://avytheone.github.io/foldy/ru/docs/examples/frame/groups/) · [quantile.ts](https://avytheone.github.io/foldy/ru/docs/examples/frame/quantile/) · [window.ts](https://avytheone.github.io/foldy/ru/docs/examples/frame/window/) · [ordered-window.ts](https://avytheone.github.io/foldy/ru/docs/examples/frame/ordered-window/) · [pivot.ts](https://avytheone.github.io/foldy/ru/docs/examples/frame/pivot/) · [royalties.ts](https://avytheone.github.io/foldy/ru/docs/examples/frame/royalties/)
- **Выполнение плана** [stream.ts](https://avytheone.github.io/foldy/ru/docs/examples/frame/stream/) · [snapshot.ts](https://avytheone.github.io/foldy/ru/docs/examples/frame/snapshot/) · [layers.ts](https://avytheone.github.io/foldy/ru/docs/examples/frame/layers/) · [live-stock.ts](https://avytheone.github.io/foldy/ru/docs/examples/frame/live-stock/)
- **Свои исполнители** [executors.ts](https://avytheone.github.io/foldy/ru/docs/examples/frame/executors/) · [executor-errors.ts](https://avytheone.github.io/foldy/ru/docs/examples/frame/executor-errors/)

### [`@foldy/io`](packages/io/README.ru.md)

- **Чтение и конвертация** [bytes.ts](https://avytheone.github.io/foldy/ru/docs/examples/io/bytes/) · [jsonl-report.ts](https://avytheone.github.io/foldy/ru/docs/examples/io/jsonl-report/) · [csv-report.ts](https://avytheone.github.io/foldy/ru/docs/examples/io/csv-report/) · [convert.ts](https://avytheone.github.io/foldy/ru/docs/examples/io/convert/)
- **План чтения** [parquet.ts](https://avytheone.github.io/foldy/ru/docs/examples/io/parquet/)

### [`@foldy/polars`](packages/polars/README.ru.md)

- **Чтение и запись** [parquet-report.ts](https://avytheone.github.io/foldy/ru/docs/examples/polars/parquet-report/) · [write-parquet.ts](https://avytheone.github.io/foldy/ru/docs/examples/polars/write-parquet/)

### [`@foldy/quality`](packages/quality/README.ru.md)

- **Проверить артикулы** [profile.ts](https://avytheone.github.io/foldy/ru/docs/examples/quality/profile/) · [catalog.ts](https://avytheone.github.io/foldy/ru/docs/examples/quality/catalog/)

Выполните `bun packages/quality/examples/catalog.ts` из корня репозитория. [Очистка каталога Side B](https://avytheone.github.io/foldy/ru/docs/catalog-quality/) выявит совпадение артикулов в строках 1 и 2. Загрузка остановится.

### [`@foldy/stats`](packages/stats/README.ru.md)

- **Описание выборки** [pilot.ts](https://avytheone.github.io/foldy/ru/docs/examples/stats/pilot/) · [offer-prices.ts](https://avytheone.github.io/foldy/ru/docs/examples/stats/offer-prices/) · [lead-times.ts](https://avytheone.github.io/foldy/ru/docs/examples/stats/lead-times/)
- **Оценка риска** [stock-risk.ts](https://avytheone.github.io/foldy/ru/docs/examples/stats/stock-risk/) · [listening-time.ts](https://avytheone.github.io/foldy/ru/docs/examples/stats/listening-time/) · [weekly-interval.ts](https://avytheone.github.io/foldy/ru/docs/examples/stats/weekly-interval/)
- **Проверки и сравнения** [paired-sales.ts](https://avytheone.github.io/foldy/ru/docs/examples/stats/paired-sales/) · [playlists.ts](https://avytheone.github.io/foldy/ru/docs/examples/stats/playlists/) · [invitations.ts](https://avytheone.github.io/foldy/ru/docs/examples/stats/invitations/) · [audience.ts](https://avytheone.github.io/foldy/ru/docs/examples/stats/audience/) · [source-parity.ts](https://avytheone.github.io/foldy/ru/docs/examples/stats/source-parity/)

### Модели

[sales.ts](https://avytheone.github.io/foldy/ru/docs/examples/stats/sales/) · [holdout.ts](https://avytheone.github.io/foldy/ru/docs/examples/stats/holdout/) · [forecast.ts](https://avytheone.github.io/foldy/ru/docs/examples/stats/forecast/) · [traffic.ts](https://avytheone.github.io/foldy/ru/docs/examples/stats/traffic/) · [count-forecast.ts](https://avytheone.github.io/foldy/ru/docs/examples/stats/count-forecast/) · [booth-hours.ts](https://avytheone.github.io/foldy/ru/docs/examples/stats/booth-hours/) · [release-profile.ts](https://avytheone.github.io/foldy/ru/docs/examples/stats/release-profile/) · [weekly-errors.ts](https://avytheone.github.io/foldy/ru/docs/examples/stats/weekly-errors/)

### [`@foldy/forecast`](packages/forecast/README.ru.md)

- **Сезонность** [relay.ts](https://avytheone.github.io/foldy/ru/docs/examples/forecast/relay/) · [week-11.ts](https://avytheone.github.io/foldy/ru/docs/examples/forecast/week-11/) · [components.ts](https://avytheone.github.io/foldy/ru/docs/examples/forecast/components/)
- **Проверка и планирование** [changes.ts](https://avytheone.github.io/foldy/ru/docs/examples/forecast/changes/) · [backtest.ts](https://avytheone.github.io/foldy/ru/docs/examples/forecast/backtest/) · [next-week.ts](https://avytheone.github.io/foldy/ru/docs/examples/forecast/next-week/)

### Effect

[Обновлять прогноз](https://avytheone.github.io/foldy/ru/docs/examples/stats/what-if/) · [Подключать сервисы](https://avytheone.github.io/foldy/ru/docs/layers/) · [Обрабатывать ошибки](https://avytheone.github.io/foldy/ru/docs/troubleshooting/)

</details>

## Практикум в магазине пластинок

[Side B](https://avytheone.github.io/foldy/ru/docs/side-b/) — интерактивный курс из пяти частей. Разберитесь, какие альбомы заканчиваются, решите, стоит ли ставить кабину прослушивания, и составьте заказ на неделю. У каждой главы свои данные и программа, которую можно запустить.

ИИ-агент может начать с [llms.txt](https://avytheone.github.io/foldy/llms.txt), найти символ в [индексе API](https://avytheone.github.io/foldy/api/index.json) и получить [сигнатуры, импорты и проверенные примеры](https://avytheone.github.io/foldy/api/signatures.json).

[Участие в разработке](CONTRIBUTING.ru.md) · [Как собрать сайт](packages/www/README.ru.md) · [Лицензия MIT](LICENSE)
