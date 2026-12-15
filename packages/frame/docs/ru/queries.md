# Строки и выражения

Покупатель хочет узнать, что можно забрать сегодня. У части пластинок нет остатков, одна оказалась пробным экземпляром, а в каталоге гораздо больше полей, чем нужно на ценнике.

## Отберите пластинки

```ts
import { Effect } from "effect"
import { Columns, Frame, Rows } from "@foldy/frame"

const catalog = Frame.fromRows([
  { title: "Orbit", copies: 2, cents: 1400 },
  { title: "Relay", copies: null, cents: 1200 },
  { title: "Demo", copies: 1, cents: 200 },
])

const tags = catalog.pipe(
  Frame.requireValues("copies"),
  Rows.where($ => $.copies.gt(0).and($.title.isIn(["Demo"]).eq(false))),
  Rows.orderBy($ => [$.title.asc()]),
  Columns.select($ => ({ album: $.title, stock: $.copies })),
)
console.log(await Effect.runPromise(Frame.collect(tags).pipe(Effect.provide(Frame.local))))
```

Остаётся только `{ album: "Orbit", stock: 2 }`. `requireValues` убирает строки, у которых хотя бы одно указанное поле отсутствует, равно `undefined` или `null`. Одновременно сужается тип этих полей в TypeScript. Ноль проходит этот шаг. Положительное количество проверяет следующее условие.

## Соберите выражение

Функция вроде `$ => $.copies.gt(0)` вызывается при **построении** запроса. Она описывает сравнение для исполнителя. Справа можно подставить обычное число или другой столбец того же шага. Если вызвать здесь `Date.now()`, в плане останется время построения.

| Выражение | Значение |
| --- | --- |
| `$.copies.gte(2)` | Не меньше двух. Другие сравнения — `gt`, `lt`, `lte` и `eq`. |
| `$.copies.gt(0).and($.cents.lt(1500))` | Оба условия должны выполняться. Для любого из двух есть `or`. |
| `$.label.isNull()` | Проверка пропуска. `isNotNull()` проверяет наличие значения в условии. |
| `$.label.fillNull("Unknown")` | Подставить подпись, сохранив строку. |
| `Expr.ifElse($.copies.gt(0), "yes", "no")` | Вычислить значение по условию. |

`Rows.where` сохраняет только `true`. Если результат сравнения неизвестен, вызов `.eq(false)` оставит его неизвестным. Чтобы сохранить пропуски, укажите это явно, например `$.label.isNull().or($.label.eq("Arc"))`. Список для `isIn` состоит из обычных значений, выражения столбцов в нём недопустимы.

`Columns.select` задаёт все поля результата. `Columns.derive` сохраняет остальные столбцы и может заменить одноимённое поле. Все выражения шага видят его вход. Чтобы обратиться к новому полю, добавьте следующий шаг. Большинство операций допускают и `Rows.where(catalog, predicate)`, и `catalog.pipe(Rows.where(predicate))`.

## Переиспользуйте правило магазина

Именованный фильтр описывает минимальный набор нужных столбцов. Схемы здесь задают типы. Входные записи декодируйте в источнике.

```ts
import { Schema } from "effect"
import { Filter, Frame, Rows } from "@foldy/frame"

class Available extends Filter("side-b/Available", {
  requires: { copies: Schema.NullOr(Schema.Number) },
  where: $ => $.copies.gt(0),
}) {}

const inStock = Rows.where(Available)
const books = Frame.fromRows([{ isbn: "A", copies: 2 }]).pipe(inStock)
const records = Frame.fromRows([{ title: "Relay", copies: 1 }]).pipe(inStock)
console.log(Frame.explain(records))
```

Обе таблицы сохраняют дополнительные поля. Имя правила видно в плане. В [примере с каталогом](../../examples/catalog.ts) фильтр работает вместе с подстановкой подписи для пропущенного лейбла.

## Найдите строки по меткам или позициям

В [indexing.ts](../../examples/indexing.ts) вызов `Index.by("title").loc(["Mono", "Relay", "Mono"])` запрашивает три метки по порядку. Повтор метки повторяет **все** совпадения. Отсутствующая метка приводит к ошибке. Для изданий подойдёт `Index.by("title", "year").loc([["Mono", 2024]])`. Индекс описывает поля поиска без создания физического индекса в базе.

Позиции начинаются с нуля. `Rows.slice(1, 3)` берёт позиции 1 и 2 и обрезает границы по длине. `Rows.takeAt([-1, 0, -1])` запрашивает последнюю, первую и снова последнюю строку. Несуществующая позиция даёт ошибку. Для устойчивого порядка добавьте последним ключом сортировки уникальный идентификатор.

## Уберите повторы

`Frame.distinct("title")` вернёт один столбец уникальных названий. `Frame.distinct()` сравнит целые строки. Чтобы оставить чек целиком после исправления, отсортируйте версии и вызовите `Rows.dropDuplicates({ by: ["id"], keep: "last" })`. По умолчанию остаётся первая строка в текущем порядке. [Пример с запоздалой выгрузкой](../../examples/concat.ts).
