# Первый запрос

До закрытия магазина пластинок Side B пять минут. Поставщик ждёт заказ. Каких альбомов осталось меньше трёх экземпляров?

## Запустите пример

До первого релиза в npm запускайте пример из репозитория. Понадобятся Git и [Bun](https://bun.sh/). Откройте терминал и выполните команды.

```sh
git clone https://github.com/avytheone/foldy.git
cd foldy
bun install --frozen-lockfile
bun packages/frame/examples/shelf.ts
```

Проверьте, что в результате две строки именно в таком порядке.

| title | copies |
| --- | ---: |
| Relay | 1 |
| Orbit | 2 |

У Dunes шесть копий, а у Mono ровно три. Оба альбома остались за порогом. В файле [shelf.ts](../../examples/shelf.ts) замените `lowStock(3)` на `lowStock(4)` и повторите последнюю команду. Под Orbit появится Mono.

<!-- interactive -->

## Напишите запрос с нуля

Сохраните код ниже в файле `shop.ts` в корне репозитория и запустите его командой `bun shop.ts`. Команда `bun install` уже подключила `@foldy/frame` из репозитория, поэтому его можно импортировать в примере.

Пакеты Foldy в npm можно будет узнать по префиксу [`@foldy`](https://www.npmjs.com/org/foldy). Пакет с именем `foldy` принадлежит другому проекту.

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

**Строка** описывает один альбом. **Столбец** — это поле всех альбомов, например `copies`. **Фрейм** описывает, как из исходных строк получить нужную таблицу.

1. `fromRows` задаёт тип строки. Попробуйте написать `copies` с опечаткой. Редактор сможет подсветить ошибку ещё до запуска.
2. `pipe` передаёт результат каждого шага следующему. `Rows.where` оставляет строки, где `copies < 3`. Аргумент `$` даёт доступ к выражениям для столбцов. Его можно назвать `row`.
3. `Rows.orderBy` ставит на первое место самый дефицитный альбом. При равном количестве решает название.

## Когда читаются данные?

`Frame.collect` превращает запрос в **Effect** — описание работы, у которой есть результат и возможные ошибки. Для выполнения нужен сервис-исполнитель. **Слой** `Frame.local` предоставляет такого исполнителя для данных в памяти.

Последний вызов `Effect.runPromise` запускает программу и возвращает промис со строками. Если приложение уже работает на Effect, используйте `yield* Frame.collect(query)` внутри программы, а [слой подключите при запуске](layers.md).

Теперь известно, что заканчивается. [Сколько экземпляров заказать и во сколько они обойдутся?](order.md)
