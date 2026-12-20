# `@foldy/quality`

Решите, можно ли загружать данные. Посчитайте пропуски и повторы в результате запроса Foldy, сравните два профиля и примените свои правила приёмки.

[Качество данных](https://avytheone.github.io/foldy/ru/docs/quality/) · [Примеры](https://avytheone.github.io/foldy/ru/docs/examples/?pkg=quality&format=repo) · [Справочник API](https://avytheone.github.io/foldy/ru/docs/reference/#quality) · [English](README.md)

## Каждый артикул указывает на одну строку?

Поставщик прислал четыре строки. У каждой должен быть свой артикул. Сколько артикулов пропущено и сколько повторяют уже известный код?

![В трёх из четырёх строк стоит A, в одной пропуск. У кода A два повтора.](docs/example.svg)

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Quality } from "@foldy/quality"

const rows = Frame.fromRows([{ sku: "A" }, { sku: "A" }, { sku: "A" }, { sku: null }])
const profile = await Effect.runPromise(rows.pipe(Quality.profile("sku"), Effect.provide(Frame.local)))
const report = Quality.assess(profile, {
  minRows: 1,
  columns: { sku: { required: true, unique: true } },
})
console.log(JSON.stringify({ rows: profile.rows, ...profile.columns.sku, passed: report.passed }))
```

```json
{"rows":4,"known":3,"missing":1,"missingRate":0.25,"distinctKnown":1,"duplicates":2,"passed":false}
```

Первое вхождение A учитывается один раз. Следующие два считаются повторами. Пустая ячейка нарушает отдельное правило `required`. Оба нарушения видны в `report.violations`. Если продолжать нельзя, [`Quality.enforce(report)`](https://avytheone.github.io/foldy/ru/docs/reference/quality/Quality.enforce/) вернёт типизированную ошибку `QualityRejected`.

## Сколько стоит проверка?

[`Quality.profile`](https://avytheone.github.io/foldy/ru/docs/reference/quality/Quality.profile/) запрашивает одну сводку и получает одну строку. Для точного подсчёта разных значений нужна память, пропорциональная числу различных известных значений. `assess`, `diff` и `enforce` используют готовые результаты без повторного чтения.

При сравнении двух преобразований решите, нужен ли [общий снимок](https://avytheone.github.io/foldy/ru/docs/streams-and-snapshots/). Локальный снимок хранит входные строки в памяти. Для работы пакета нужны только `@foldy/frame` и `effect`.

## Запуск из исходников

У всех библиотек Foldy общая версия. Серия `0.0.*` предназначена для локальных сборок. В npm первой выйдет версия `0.1.0`.

[Клонируйте репозиторий](https://avytheone.github.io/foldy/ru/docs/start/) и выполните в его корне `bun install --frozen-lockfile`. Сохраните там же пример как `main.ts` и запустите `bun main.ts`. Вторая команда [проверит каталог из пяти строк](https://avytheone.github.io/foldy/ru/docs/catalog-quality/), покажет идентификаторы конфликтующих строк и отклонит загрузку.

```sh
bun packages/quality/examples/profile.ts
bun packages/quality/examples/catalog.ts
bun packages/quality/examples/prices-at-sale.ts
```

В [примере с ценой на момент продажи](https://avytheone.github.io/foldy/ru/docs/prices-at-sale/) две продажи остаются без цены. Условие обязательной пары выбирает приложение через `Quality.assess`.

[Foldy](https://github.com/avytheone/foldy) · [MIT](https://github.com/avytheone/foldy/blob/main/LICENSE)
