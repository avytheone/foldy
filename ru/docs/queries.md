# Строки и выражения

Решите, какие строки оставить и какие поля показать. За строки отвечает **фильтр**, за набор столбцов — **проекция**. Поля, по которым вы фильтруете, понадобятся до применения условия.

**Фильтр и проекция**. В логе есть имя узла, код HTTP и токен. Один узел вернул 200, другой 503.

- Оставить ошибки → 1 строка, 3 поля. Фильтр убрал успешный запрос. В оставшейся строке по-прежнему есть токен.
- Только имена проблемных узлов → 1 строка, 1 поле. Сначала отберите строки по коду, затем выведите только имя. Токен в отчёт не попадёт.

Покупатель хочет узнать, что можно забрать сегодня. У части пластинок нет остатков, одна оказалась пробным экземпляром, а в каталоге гораздо больше полей, чем нужно на ценнике.

## Отберите пластинки

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const catalog = Frame.fromRows([
  { title: "Orbit", copies: 2, cents: 1400 },
  { title: "Relay", copies: null, cents: 1200 },
  { title: "Demo", copies: 1, cents: 200 },
])

const tags = catalog.pipe(
  Frame.requireValues("copies"),
  Frame.where($ => $.copies.gt(0).and($.title.isIn(["Demo"]).eq(false))),
  Frame.orderBy($ => [$.title.asc()]),
  Frame.select($ => ({ album: $.title, stock: $.copies })),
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
| `Frame.ifElse($.copies.gt(0), "yes", "no")` | Вычислить значение по условию. |

`Frame.where` сохраняет только `true`. Если результат сравнения неизвестен, вызов `.eq(false)` оставит его неизвестным. Чтобы сохранить пропуски, укажите это явно, например `$.label.isNull().or($.label.eq("Arc"))`. Список для `isIn` состоит из обычных значений, выражения столбцов в нём недопустимы.

`Frame.select` задаёт все поля результата. `Frame.derive` сохраняет остальные столбцы и может заменить одноимённое поле. Все выражения шага видят его вход. Чтобы обратиться к новому полю, добавьте следующий шаг. Большинство операций допускают и `Frame.where(catalog, predicate)`, и `catalog.pipe(Frame.where(predicate))`.

## Переиспользуйте правило магазина

Именованный фильтр описывает минимальный набор нужных столбцов. Схемы здесь задают типы. Входные записи декодируйте в источнике.

```ts
import { Schema } from "effect"
import { Frame } from "@foldy/frame"

class Available extends Frame.Filter("side-b/Available", {
  requires: { copies: Schema.NullOr(Schema.Number) },
  where: $ => $.copies.gt(0),
}) {}

const inStock = Frame.where(Available)
const books = Frame.fromRows([{ isbn: "A", copies: 2 }]).pipe(inStock)
const records = Frame.fromRows([{ title: "Relay", copies: 1 }]).pipe(inStock)
console.log(Frame.explain(records))
```

Обе таблицы сохраняют дополнительные поля. Имя правила видно в плане. В [примере с каталогом](/foldy/ru/docs/examples/frame/catalog.md) фильтр работает вместе с подстановкой подписи для пропущенного лейбла.

Чтобы использовать одно правило в нескольких расчётах, попробуйте [оптики и выборки](/foldy/ru/docs/optics.md). Правило `Selection.where(Offer, $ => $.copies.gt(100)).select(price)` выбирает цены по остатку. Передайте его в `Frame.select`, чтобы прочитать их, или в `Frame.update`, чтобы изменить их с сохранением всех строк.

## Найдите строки по меткам или позициям

**Метка** принадлежит записи, а **позиция** зависит от текущего порядка строк. Чтобы следить за конкретной заявкой, ищите её по номеру. Чтобы узнать, кто следующий в очереди, берите первую строку.

**Метки и позиции**. Задачи B, A, C отсортировали по алфавиту. Какую задачу вы получите теперь?

- Позиция 0 → Задача A. После сортировки первая задача сменилась. Позиция нужна, когда важен порядок.
- Метка B → Задача B. Метка осталась у задачи. Если она встречается дважды, поиск может вернуть две строки.

В [indexing.ts](/foldy/ru/docs/examples/frame/indexing.md) вызов `Frame.indexBy("title").loc(["Mono", "Relay", "Mono"])` запрашивает три метки по порядку. Повтор метки повторяет **все** совпадения. Отсутствующая метка приводит к ошибке. Для изданий подойдёт `Frame.indexBy("title", "year").loc([["Mono", 2024]])`. Индекс описывает поля поиска без создания физического индекса в базе.

Позиции начинаются с нуля. `Frame.slice(1, 3)` берёт позиции 1 и 2 и обрезает границы по длине. `Frame.takeAt([-1, 0, -1])` запрашивает последнюю, первую и снова последнюю строку. Несуществующая позиция даёт ошибку. Для устойчивого порядка добавьте последним ключом сортировки уникальный идентификатор.

## Уберите повторы

`Frame.distinct("title")` вернёт один столбец уникальных названий. `Frame.distinct()` сравнит целые строки. Чтобы оставить чек целиком после исправления, отсортируйте версии и вызовите `Frame.dropDuplicates({ by: ["id"], keep: "last" })`. По умолчанию остаётся первая строка в текущем порядке. [Пример с запоздалой выгрузкой](/foldy/ru/docs/examples/frame/concat.md).

[Зачем здесь магазин пластинок? Введение в практикум Side B](/foldy/ru/docs/side-b.md)

## API в коде

[`Frame.fromRows`](/foldy/ru/docs/reference/frame/Frame.fromRows.md) · [`Frame.requireValues`](/foldy/ru/docs/reference/frame/Frame.requireValues.md) · [`Frame.where`](/foldy/ru/docs/reference/frame/Frame.where.md) · [`expr.gt`](/foldy/ru/docs/reference/frame/expr.gt.md) · [`expr.and`](/foldy/ru/docs/reference/frame/expr.and.md) · [`expr.isIn`](/foldy/ru/docs/reference/frame/expr.isIn.md) · [`expr.eq`](/foldy/ru/docs/reference/frame/expr.eq.md) · [`Frame.orderBy`](/foldy/ru/docs/reference/frame/Frame.orderBy.md) · [`expr.asc`](/foldy/ru/docs/reference/frame/expr.asc.md) · [`Frame.select`](/foldy/ru/docs/reference/frame/Frame.select.md) · [`Frame.collect`](/foldy/ru/docs/reference/frame/Frame.collect.md) · [`Frame.local`](/foldy/ru/docs/reference/frame/Frame.local.md) · [`Frame.Filter`](/foldy/ru/docs/reference/frame/Frame.Filter.md) · [`Frame.explain`](/foldy/ru/docs/reference/frame/Frame.explain.md)
