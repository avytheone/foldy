# `@foldy/frame`

[Руководство](https://avytheone.github.io/foldy/ru/docs/start/) · [Устройство запроса](https://avytheone.github.io/foldy/ru/docs/thinking-in-frames/) · [API](https://avytheone.github.io/foldy/ru/docs/reference/#frame) · [Примеры](https://avytheone.github.io/foldy/ru/docs/examples/) · [English](README.md)

Соберите типизированный запрос к таблице и решите, когда его выполнить. Тип `Frame<Row, E, R>` хранит форму результата, возможные ошибки источника и необходимые сервисы.

## Начните с вопроса

Какой альбом заказать в первую очередь?

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const shelf = Frame.fromRows([
  { title: "Orbit", copies: 2 },
  { title: "Relay", copies: 1 },
])

const first = shelf.pipe(
  Frame.orderBy($ => [$.copies.asc(), $.title.asc()]),
  Frame.preview({ rows: 1 }),
)
console.log(await Effect.runPromise(first.pipe(Effect.provide(Frame.local))))
```

Первым идёт Relay. Источником для такого запроса могут быть `Frame.fromEffect` и `Frame.fromStream`. Для данных извне передайте схему декодирования строки.

[Оптики полей](https://avytheone.github.io/foldy/ru/docs/optics/) позволяют использовать одно поле в запросах и на отдельных записях. Для отдельного модуля с правилами импортируйте `{ Selection }` из `@foldy/frame/selection`. Примените `Selection.withOptics` к схеме Effect и выберите поле через `Offer.optic($ => $.price)`. [Выбор и обновление цен](https://avytheone.github.io/foldy/ru/docs/examples/frame/optics/).

## Выберите результат

- `Frame.collect` возвращает все строки. Если ответ длиннее `maxRows`, вы получите ошибку. [Предпросмотр и сбор целиком](https://avytheone.github.io/foldy/ru/docs/results/).
- `Frame.stream` выдаёт строки по мере готовности. `Frame.run` передаёт их приёмнику Effect. [Запись CSV и JSONL](https://avytheone.github.io/foldy/ru/docs/destinations/).
- `Frame.write` поручает выгрузку движку. [Запись Parquet](https://avytheone.github.io/foldy/ru/docs/polars/).
- `Frame.withMaterialized` позволяет выполнить несколько запросов к одним и тем же данным. [Сравнить два запуска](https://avytheone.github.io/foldy/ru/docs/execution/).
- [Effect Atom и Reactivity](https://avytheone.github.io/foldy/ru/docs/reactivity/) обновляют запрос при смене параметров и успешной записи данных.

[live-stock.ts](https://avytheone.github.io/foldy/ru/docs/examples/frame/live-stock/) · [Слои](https://avytheone.github.io/foldy/ru/docs/layers/) · [`@foldy/frame/adapter`](https://avytheone.github.io/foldy/ru/docs/adapters/)

## Запуск из исходников

У всех библиотек Foldy общая версия. Серия `0.0.*` предназначена для локальных сборок. В npm первой выйдет версия `0.1.0`.

[Установите зависимости в репозитории](https://avytheone.github.io/foldy/ru/docs/start/) и выполните команду из его корня.

```sh
bun packages/frame/examples/shelf.ts
```

[Foldy on GitHub](https://github.com/avytheone/foldy) · [MIT](https://github.com/avytheone/foldy/blob/main/LICENSE)
