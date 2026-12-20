# Первые шаги

Foldy позволяет составлять типизированные запросы к данным на TypeScript. Возьмём четыре строки с остатками, найдём товары для заказа и выполним запрос через Effect. Понадобятся Node.js 24 и npm. Для запуска примеров на TypeScript также подойдёт [Bun](https://bun.sh/).

## Запустите пример

**Экспериментальная публичная версия. До 1.0 возможны несовместимые изменения.** Создайте проект с ESM и установите [`@foldy/frame`](https://www.npmjs.com/package/@foldy/frame) и Effect. Имя `foldy` без префикса в npm принадлежит другому проекту.

```sh
mkdir foldy-demo
cd foldy-demo
npm init --yes
npm pkg set type=module
npm install --save-exact effect@4.2.1 @foldy/frame@0.1.0
```

[Запрос к остаткам](../../examples/shelf.ts) ниже должен вернуть две строки в таком порядке.

| title | copies |
| --- | ---: |
| Relay | 1 |
| Orbit | 2 |

Почему две? У Mono ровно три экземпляра, у Dunes шесть.

**Фильтр** проверяет условие для каждой строки. Оставим товары, у которых остаток строго меньше трёх. Если заменить «меньше» на «не больше», в результат попадут и товары с остатком три.

<!-- idea:filter -->

## Напишите запрос с нуля

Сохраните код в файле `shop.ts` в папке `foldy-demo`. Выполните `node shop.ts` или `bun shop.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const shelf = Frame.fromRows([
  { title: "Orbit", copies: 2 },
  { title: "Dunes", copies: 6 },
  { title: "Relay", copies: 1 },
  { title: "Mono", copies: 3 },
])

const query = shelf.pipe(
  Frame.where($ => $.copies.lt(3)),
  Frame.orderBy($ => [$.copies.asc(), $.title.asc()]),
)

const program = Frame.collect(query).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(program)))
```

```json
[{"title":"Relay","copies":1},{"title":"Orbit","copies":2}]
```

- Для `Frame.fromRows` TypeScript выводит тип строки `{ title: string, copies: number }`. Если ошибиться в имени `copies`, редактор подчеркнёт опечатку. При запуске файла и Node.js, и Bun пропускают проверку типов.
- `pipe` передаёт результат каждого шага следующему. В `Frame.where` через `$` доступны текущие столбцы. `Frame.orderBy` ставит на первое место самый маленький остаток, а при равенстве сравнивает названия.
- Обе операции сохраняют тип строки. Через `Frame.Row<typeof query>` его можно использовать в своём коде.

Замените `lt(3)` на `lt(4)`. Какая строка появится третьей? Увеличьте порог на диаграмме и проверьте себя.

<!-- interactive -->

## Проверьте типы

Установите компилятор TypeScript и типы Node.js в проект. При успешной проверке `shop.ts` компилятор ничего не выведет.

```sh
npm install --save-dev typescript@7 @types/node@24
npx tsc --ignoreConfig --noEmit --target esnext \
  --module preserve --moduleResolution bundler --strict \
  --skipLibCheck --types node --allowImportingTsExtensions shop.ts
```

В одном месте замените `$.copies` на `$.copys`. Ошибка появится в месте обращения к столбцу. Верните правильное имя.

## Когда читаются данные?

При построении запроса Foldy записывает шаги. `Frame.collect` превращает их в программу на Effect, которая описывает чтение результата. `Frame.local` предоставляет исполнитель для данных в памяти. Запуск происходит в `Effect.runPromise`. Если приложение уже работает на Effect, используйте `yield* Frame.collect(query)` и [предоставьте слой один раз](layers.md).

Такое разделение полезно при смене источника. Преобразование по этим двум столбцам можно применить и к [файлу CSV](../../../io/docs/ru/csv.md). Файл добавит ошибки декодирования и требование к файловой системе. TypeScript сохранит их до конца запроса.

## Подключите пакеты для других руководств

Для первого запроса достаточно Frame и Effect. В других примерах из одного файла посмотрите на импорты и добавьте нужные пакеты в тот же проект.

```sh
npm install --save-exact @foldy/io@0.1.0 @foldy/quality@0.1.0
npm install --save-exact @foldy/stats@0.1.0 @foldy/forecast@0.1.0
```

Для Forecast нужен Stats. Для [запросов к Parquet](../../../polars/docs/ru/README.md) добавьте Polars на платформе с подходящей нативной сборкой. В примерах для создания тестовых файлов используется прямой импорт `nodejs-polars`.

```sh
npm install --save-exact @foldy/io@0.1.0 @foldy/polars@0.1.0 nodejs-polars@0.26.2
```

## Запустите примеры из репозитория

Для команд вида `bun packages/…` нужны файлы из репозитория Foldy. Установите Git и Bun и выполните тот же запрос к остаткам в отдельной папке.

```sh
git clone --branch v0.1.0 --depth 1 https://github.com/avytheone/foldy.git
cd foldy
bun install --frozen-lockfile
bun packages/frame/examples/shelf.ts
```

Остальные команды для примеров из репозитория запускайте в `foldy/`. В нём доступны все шесть библиотек, включая пакеты для статистики и прогнозов.

## Куда дальше

- [Подберите пакеты для отчёта](why-foldy.md) и разберитесь, что проверяют компилятор, схема и сам аналитик.
- [Проследите, как меняются данные и типы](thinking-in-frames.md) на каждом шаге запроса.
- [Соберите отчёт по двум файлам](../../../io/docs/ru/csv-report.md) и проверьте выгрузку. Для больших объёмов [ограничьте выдачу](large-inputs.md#поставьте-ограничение-в-нужном-месте).
- [Рассчитайте стоимость заказа в Side B](order.md). [Курс](side-b.md) начинается с тех же четырёх альбомов и постепенно подводит к статистике и прогнозированию.

## Версии

Версии пакетов Foldy в одном проекте должны совпадать.

Сохраните файл блокировки зависимостей вместе с отчётом, если его придётся повторить. Ограничения описаны [в заметках к версии 0.1.0](https://github.com/avytheone/foldy/blob/v0.1.0/releases/0.1.0.ru.md).
