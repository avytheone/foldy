# <img src="packages/www/public/mark.svg" width="32" height="32" alt="" /> Foldy

[Документация](https://avytheone.github.io/foldy/ru/docs/) · [Примеры](https://avytheone.github.io/foldy/ru/docs/examples/) · [API](https://avytheone.github.io/foldy/ru/docs/api/) · [English](README.md)

**Типизированные таблицы для [Effect](https://effect.website/) и TypeScript.** Собирайте запросы к массивам, потокам и файлам. На каждом шаге TypeScript знает форму строки, возможные ошибки и нужные сервисы. При запуске передайте исполнителя через Layer.

## Попробуйте на примере магазина пластинок

Магазин Side B закроется через пять минут. Каких альбомов осталось меньше трёх экземпляров?

```ts
import { Effect } from "effect"
import { Frame, Rows } from "@foldy/frame"

const shelf = Frame.fromRows([
  { title: "Orbit", copies: 2 },
  { title: "Dunes", copies: 6 },
  { title: "Relay", copies: 1 },
  { title: "Mono", copies: 3 },
])

const query = shelf.pipe(
  Rows.where($ => $.copies.lt(3)),
  Rows.orderBy($ => [$.copies.asc(), $.title.asc()]),
)

const program = Frame.collect(query).pipe(Effect.provide(Frame.local))
console.table(await Effect.runPromise(program))
```

| title | copies |
| --- | ---: |
| Relay | 1 |
| Orbit | 2 |

[Поменяйте порог](https://avytheone.github.io/foldy/ru/docs/start/) прямо в браузере. Затем [посчитайте стоимость заказа](https://avytheone.github.io/foldy/ru/docs/order/), [найдите дубликат в прайсе](https://avytheone.github.io/foldy/ru/docs/combine/) и [сверьте поставку](https://avytheone.github.io/foldy/ru/docs/examples/frame/delivery/).

## Запустите локально

Пакеты Foldy в npm будут выходить с префиксом [`@foldy`](https://www.npmjs.com/org/foldy). Пакет с именем `foldy` принадлежит другому проекту.

До первого релиза запускайте примеры из репозитория. Установите Git и [Bun](https://bun.sh/), затем выполните команды в терминале. Bun подключит `@foldy/frame` и остальные пакеты локально.

```sh
git clone https://github.com/avytheone/foldy.git
cd foldy
bun install --frozen-lockfile
bun packages/frame/examples/shelf.ts
bun packages/frame/examples/restock.ts
```

Второй пример заказывает девять пластинок на 116 долларов. Код выше можно сохранить в корне репозитория в файле `shop.ts` и запустить командой `bun shop.ts`.

## Выберите пакет

| Пакет | Задачи | С чего начать |
| --- | --- | --- |
| [`@foldy/frame`](packages/frame/README.ru.md) | Выборка, соединение, агрегация и потоковая обработка. Включает `Frame.local`. | [Первый запрос](https://avytheone.github.io/foldy/ru/docs/start/) |
| [`@foldy/io`](packages/io/README.ru.md) | Чтение и запись CSV и JSON Lines с проверкой через Effect Schema. | [Из байтов в строки](https://avytheone.github.io/foldy/ru/docs/io/) |
| [`@foldy/polars`](packages/polars/README.ru.md) | Запросы к локальным файлам Parquet через Polars. | [Поддерживаемые операции](https://avytheone.github.io/foldy/ru/docs/polars/) |
| [`@foldy/stats`](packages/stats/README.ru.md) | Распределения, тесты, корреляции, регрессия, бутстреп и PCA. | [Кабина прослушивания](https://avytheone.github.io/foldy/ru/docs/stats/) |

## Уже работаете с Effect?

- [Соберите слои](https://avytheone.github.io/foldy/ru/docs/layers/). План сохраняет зависимости источника. Для `Frame.check` нужен только исполнитель.
- [Выберите способ получить результат](https://avytheone.github.io/foldy/ru/docs/results/). Посмотрите, что произойдёт при ошибке после двух корректных строк.
- [Используйте общий снимок](https://avytheone.github.io/foldy/ru/docs/execution/), когда список и итог должны совпасть.
- [Напишите адаптер](https://avytheone.github.io/foldy/ru/docs/adapters/) для источника, приёмника или движка выполнения.

[Как участвовать в разработке](CONTRIBUTING.ru.md) · [Сборка сайта](packages/www/README.ru.md) · [Лицензия MIT](LICENSE)
