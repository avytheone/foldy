# Первые шаги

Foldy позволяет составлять типизированные запросы к данным на TypeScript. Возьмём четыре строки с остатками, найдём товары для заказа и выполним запрос через Effect. Понадобятся Git и [Bun](https://bun.sh/).

## Запустите пример

Пока пакеты не опубликованы в npm, работаем из репозитория. Выполните в терминале следующие команды.

```sh
git clone https://github.com/avytheone/foldy.git
cd foldy
bun install --frozen-lockfile
bun packages/frame/examples/shelf.ts
```

[Программа](/foldy/ru/docs/examples/frame/shelf.md) выведет две строки в таком порядке.

| title | copies |
| --- | ---: |
| Relay | 1 |
| Orbit | 2 |

Почему две? У Mono ровно три экземпляра, у Dunes шесть.

**Фильтр** проверяет условие для каждой строки. Оставим товары, у которых остаток строго меньше трёх. Если заменить «меньше» на «не больше», в результат попадут и товары с остатком три.

**Фильтр строк**. В логе три запроса на 40, 100 и 260 мс. Какие считать медленными?

- Больше 100 мс → 260 мс. Порог превысил один запрос.
- От 100 мс → 100 и 260 мс. Включили саму границу и получили вдвое больше запросов для проверки.

## Напишите запрос с нуля

Сохраните код в файле `shop.ts` в корне клонированного репозитория и выполните `bun shop.ts`. При установке Bun связал `@foldy/frame` с локальным пакетом. Имя `foldy` без префикса в npm принадлежит другому проекту.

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

- Для `Frame.fromRows` TypeScript выводит тип строки `{ title: string, copies: number }`. Если ошибиться в имени `copies`, редактор подчеркнёт опечатку. При запуске Bun не проверяет типы.
- `pipe` передаёт результат каждого шага следующему. В `Frame.where` через `$` доступны текущие столбцы. `Frame.orderBy` ставит на первое место самый маленький остаток, а при равенстве сравнивает названия.
- Обе операции сохраняют тип строки. Через `Frame.Row<typeof query>` его можно использовать в своём коде.

Замените `lt(3)` на `lt(4)`. Какая строка появится третьей? Увеличьте порог на диаграмме и проверьте себя.

[Открыть интерактивный пример](/foldy/ru/docs/start/#demo-start)

## Проверьте типы

Сохраните исходный вариант программы. В корне проекта попросите установленный компилятор проверить именно `shop.ts`. При успешной проверке он ничего не выведет.

```sh
node_modules/.bin/tsc --ignoreConfig --noEmit --target esnext \
  --module preserve --moduleResolution bundler --strict \
  --skipLibCheck --types node --allowImportingTsExtensions shop.ts
```

В одном месте замените `$.copies` на `$.copys`. Ошибка появится в месте обращения к столбцу. Верните правильное имя. Общая команда `bun run typecheck` проверяет исходники проекта и пропускает отдельные файлы в корне.

## Когда читаются данные?

При построении запроса Foldy записывает шаги. `Frame.collect` превращает их в программу на Effect, которая описывает чтение результата. `Frame.local` предоставляет исполнитель для данных в памяти. Запуск происходит в `Effect.runPromise`. Если приложение уже работает на Effect, используйте `yield* Frame.collect(query)` и [предоставьте слой один раз](/foldy/ru/docs/layers.md).

Такое разделение полезно при смене источника. Преобразование по этим двум столбцам можно применить и к [файлу CSV](/foldy/ru/docs/csv.md). Файл добавит ошибки декодирования и требование к файловой системе. TypeScript сохранит их до конца запроса.

## Куда дальше

- [Подберите пакеты для отчёта](/foldy/ru/docs/why-foldy.md) и разберитесь, что проверяют компилятор, схема и сам аналитик.
- [Проследите, как меняются данные и типы](/foldy/ru/docs/thinking-in-frames.md) на каждом шаге запроса.
- [Соберите отчёт по двум файлам](/foldy/ru/docs/csv-report.md) и проверьте выгрузку. Для больших объёмов [ограничьте выдачу](/foldy/ru/docs/large-inputs/#поставьте-ограничение-в-нужном-месте).
- [Рассчитайте стоимость заказа в Side B](/foldy/ru/docs/order.md). [Курс](/foldy/ru/docs/side-b.md) начинается с тех же четырёх альбомов и постепенно подводит к статистике и прогнозированию.

## Версии

У всех библиотек Foldy общая версия. Серия `0.0.*` предназначена для локальных сборок. В npm первой выйдет версия `0.1.0`.

**До версии 1.0.0 все пакеты Foldy экспериментальны и нестабильны.** API и поведение могут измениться в любой момент без предупреждения. Сохраните ревизию и файл зависимостей вместе с отчётом, если его придётся повторить.

## API в коде

[`Frame.fromRows`](/foldy/ru/docs/reference/frame/Frame.fromRows.md) · [`Frame.where`](/foldy/ru/docs/reference/frame/Frame.where.md) · [`expr.lt`](/foldy/ru/docs/reference/frame/expr.lt.md) · [`Frame.orderBy`](/foldy/ru/docs/reference/frame/Frame.orderBy.md) · [`expr.asc`](/foldy/ru/docs/reference/frame/expr.asc.md) · [`Frame.collect`](/foldy/ru/docs/reference/frame/Frame.collect.md) · [`Frame.local`](/foldy/ru/docs/reference/frame/Frame.local.md)
