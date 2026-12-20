# `@foldy/frame`

Составьте запрос к таблице на TypeScript. Его можно применить к массиву, результату Effect или потоку. Исполнителя выберите при запуске. Тип `Frame<Row, E, R>` хранит сведения о доступных столбцах, возможных ошибках источника и необходимых сервисах.

[Первый запрос](https://avytheone.github.io/foldy/ru/docs/start/) · [Как устроен фрейм](https://avytheone.github.io/foldy/ru/docs/thinking-in-frames/) · [Примеры](https://avytheone.github.io/foldy/ru/docs/examples/?pkg=frame&format=repo) · [API](https://avytheone.github.io/foldy/ru/docs/reference/#frame) · [npm](https://www.npmjs.com/package/@foldy/frame) · [English](README.md)

**Экспериментальная публичная версия. До 1.0 возможны несовместимые изменения.** [Что в выпуске](https://github.com/avytheone/foldy/blob/v0.1.0/releases/0.1.0.ru.md)

## Установка

```sh
npm install --save-exact effect@4.2.1 @foldy/frame@0.1.0
```

Версии пакетов Foldy в одном проекте должны совпадать.

Сохраните программу ниже как `main.ts` в проекте с ESM и запустите её командой `node main.ts` на Node.js 24 или `bun main.ts`.

## Сохраните строку без цены

В заказе два альбома, а поставщик прислал цену лишь на один. Левое соединение сохранит в заказе оба. Ограничение `many-to-one` разрешает повторы в заказе и запрещает их в прайсе, даже если у двух строк с одним названием одинаковая цена.

![Две пластинки Orbit по 1 400 центов стоят 2 800. У Relay нет цены, сумма равна null.](docs/example.svg)

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const order = Frame.fromRows([
  { title: "Orbit", copies: 2 },
  { title: "Relay", copies: 1 },
])
const prices = Frame.fromRows([{ title: "Orbit", cents: 1400 }])

const bill = order.pipe(
  Frame.join(prices, {
    on: ["title"], how: "left", cardinality: "many-to-one",
  }),
  Frame.select($ => ({
    title: $.title, copies: $.copies, cents: $.cents,
    total: $.copies.mul($.cents),
  })),
  Frame.orderBy($ => [$.title.asc()]),
)

type Line = Frame.Row<typeof bill>
const read = Frame.collect(bill).pipe(Effect.provide(Frame.local))
const lines: readonly Line[] = await Effect.runPromise(read)
console.log(JSON.stringify(lines))
```

```json
[
  {"title":"Orbit","copies":2,"cents":1400,"total":2800},
  {"title":"Relay","copies":1,"cents":null,"total":null}
]
```

**Неизвестная цена остаётся неизвестной.** TypeScript выводит тип `total: number | null`. Для проверки уникальности добавьте в `prices` вторую строку с Orbit. При выполнении [`Frame.join`](https://avytheone.github.io/foldy/ru/docs/reference/frame/Frame.join/) вернёт ошибку `DataViolation` с правилом `duplicate-join-key`. [Проверить все три прайса](https://avytheone.github.io/foldy/ru/docs/examples/frame/join/).

Для [подготовки значений](https://avytheone.github.io/foldy/ru/docs/expressions/) есть `Text.trim`, `Text.upper`, `Text.lower` и `Num.abs`. [Пример с метками времени](https://avytheone.github.io/foldy/ru/docs/examples/frame/preparation/) сохраняет исходный текст и определяет московский день для каждого момента.

## Выберите способ получить результат

| Что нужно | Операция |
| --- | --- |
| Посмотреть первые десять строк | [`Frame.preview({ rows: 10 })`](https://avytheone.github.io/foldy/ru/docs/reference/frame/Frame.preview/) |
| Получить все строки в пределах лимита | [`Frame.collect({ maxRows: 10 })`](https://avytheone.github.io/foldy/ru/docs/reference/frame/Frame.collect/) вернёт ошибку на одиннадцатой строке. |
| Читать строки по мере готовности | [`Frame.stream`](https://avytheone.github.io/foldy/ru/docs/reference/frame/Frame.stream/). Сортировка всё равно может потребовать весь вход. |
| Построить два отчёта за одно чтение | [`Frame.withMaterialized`](https://avytheone.github.io/foldy/ru/docs/reference/frame/Frame.withMaterialized/) даёт обоим отчётам общий снимок на время вызова. |

[Группировка](https://avytheone.github.io/foldy/ru/docs/group-report/) · [Смещения, номера строк и заполнение пропусков](https://avytheone.github.io/foldy/ru/docs/window/) · [Оптика полей](https://avytheone.github.io/foldy/ru/docs/optics/) · [Реактивные отчёты](https://avytheone.github.io/foldy/ru/docs/reactivity/) · [Свои исполнители](https://avytheone.github.io/foldy/ru/docs/adapters/)

## Запуск из исходников

[Клонируйте репозиторий](https://avytheone.github.io/foldy/ru/docs/start/) и выполните в его корне `bun install --frozen-lockfile`.

Сравните прайсы и проверьте, [у каких продаж есть пара](https://avytheone.github.io/foldy/ru/docs/join-tables/). Режимы `semi` и `anti` сохраняют поля и порядок левого входа. Затем [сверьте обе стороны](https://avytheone.github.io/foldy/ru/docs/outer-reconciliation/) и [заполните пропуски в окне](https://avytheone.github.io/foldy/ru/docs/window/).

```sh
bun packages/frame/examples/join.ts
bun packages/frame/examples/filter-joins.ts
bun packages/frame/examples/outer-reconciliation.ts
bun packages/frame/examples/ordered-window.ts
```

[Foldy](https://github.com/avytheone/foldy) · [MIT](https://github.com/avytheone/foldy/blob/main/LICENSE)
