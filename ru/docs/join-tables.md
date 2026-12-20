# Соединить две таблицы без размножения строк

Добавим к поездкам названия маршрутов. Неизвестный маршрут должен остаться в отчёте. Два разных названия для одного ключа должны остановить соединение. После [подготовки](/foldy/ru/docs/start.md) сохраните программу в корне как `join.ts` и запустите `bun join.ts`.

## Укажите ограничение для справочника

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const trips = Frame.fromRows([
  { id: 1, route: "A" },
  { id: 2, route: "A" },
  { id: 3, route: "B" },
])
type Route = { route: string, name: string }

function enrich(routes: readonly Route[]) {
  const lookup = Frame.fromRows(routes).pipe(
    Frame.select($ => ({ route: $.route, line: $.name })),
  )
  const plan = trips.pipe(Frame.join(lookup, {
    on: ["route"], how: "left", cardinality: "many-to-one",
  }))
  return Frame.collect(plan).pipe(
    Effect.catchTag("DataViolation", e => Effect.succeed({ rule: e.rule })),
  )
}

const main = { route: "A", name: "Airport" }
const run = Effect.all({
  valid: enrich([main]),
  conflict: enrich([main, { route: "A", name: "Annex" }]),
})
console.log(JSON.stringify(await Effect.runPromise(run.pipe(Effect.provide(Frame.local)))))
```

```json
{
  "valid":[
    {"id":1,"route":"A","line":"Airport"},
    {"id":2,"route":"A","line":"Airport"},
    {"id":3,"route":"B","line":null}
  ],
  "conflict":{"rule":"duplicate-join-key"}
}
```

Две поездки A вполне допустимы. В правой таблице на маршрут должна приходиться максимум одна строка. Метод `Frame.join` проверяет это при выполнении. Статический тип и `Frame.check` не исследуют значения ключей. В примере код правила возвращается для наглядности. Если в справочнике есть дубликаты, остановите запись отчёта и исправьте справочник.

## Проверьте форму результата

- Режим `how: "left"` сохраняет поездку 3. Её `line` равно `null`, поэтому у нового столбца тип `string | null`. Для вывода только совпавших поездок выберите `"inner"`.
- Вызов `Frame.select` переименовывает `name` и объявляет выходные поля даже для пустого справочника. Попробуйте `enrich([])`. Все поездки останутся, у каждой будет пропуск в названии.
- Ключи с отсутствующей частью не совпадают. Согласуйте типы ключей и единицы измерения до соединения. Текст `"1"` и число `1` — разные ключи.

При `duplicate-join-key` выясните, что обозначает строка справочника. Если названия меняются с расписанием, выберите одно расписание до соединения или включите номер редакции в оба входа и в `on`. Свободное соединение многие-ко-многим размножило бы поездки вместе с приписанной им выручкой.

## Проверьте, есть ли пара

Каждая поездка должна учитываться один раз, даже если на маршруте несколько рейсов. Режим `"semi"` оставляет поездки хотя бы с одной парой, `"anti"` сохраняет поездки без пары. Оба режима сохраняют точный тип строки слева и входной порядок. Даже поле `id` может означать в таблицах разные вещи.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const trips = Frame.fromRows([
  { id: 11, route: 1 }, { id: 12, route: 1 },
  { id: 13, route: 2 }, { id: 14, route: null },
])
const timetable = Frame.fromRows([
  { id: "A", route: 1 }, { id: "B", route: 1 }, { id: "C", route: null },
])
const run = Effect.gen(function*() {
  const withRoute = yield* trips.pipe(
    Frame.join(timetable, { on: ["route"], how: "semi", cardinality: "many-to-many" }),
    Frame.collect,
  )
  const withoutRoute = yield* Frame.collect(Frame.join(trips, timetable, {
    on: ["route"], how: "anti", cardinality: "many-to-many",
  }))
  return { withRoute, withoutRoute }
})
console.log(JSON.stringify(await Effect.runPromise(run.pipe(Effect.provide(Frame.local)))))
```

```json
{
  "withRoute": [{"id":11,"route":1},{"id":12,"route":1}],
  "withoutRoute": [{"id":13,"route":2},{"id":14,"route":null}]
}
```

Поездка без маршрута не найдёт пару даже при пропуске справа. При пустом расписании `semi` не вернёт ни одной поездки, а `anti` вернёт все. В обоих случаях имена неключевых полей справа не нужны. При пустом левом входе после проверки ограничений результат пуст.

Если два рейса одного маршрута в расписании считаются ошибкой, выберите `many-to-one`. Любой режим соединения проверяет объявленную кратность, в том числе для ключей без пары. В примере такая замена даст `duplicate-join-key`. Ошибки и требуемые сервисы обоих источников сохраняются.

Локально каждый запрос читает правый вход и строит множество различных полных ключей. Левый поток можно читать по мере выдачи, если для него не требуется уникальность. При проверке уникальности исполнитель хранит встреченные ключи и отобранные строки до конца левого входа. Два запроса выше выполняются независимо. Для меняющегося источника явно [выберите общий снимок](/foldy/ru/docs/streams-and-snapshots.md).

Другие условия сопоставления разобраны в уроках о [строках без пары с обеих сторон](/foldy/ru/docs/outer-reconciliation.md) и о [цене на момент продажи](/foldy/ru/docs/prices-at-sale.md).

[Соберите отчёт по двум CSV](/foldy/ru/docs/csv-report.md) и проверьте итоги после соединения. Подробнее об [изменении числа строк](/foldy/ru/docs/query-shape.md) и [ограничениях соединений Parquet](/foldy/ru/docs/polars.md).

## API в коде

[`Frame.fromRows`](/foldy/ru/docs/reference/frame/Frame.fromRows.md) · [`Frame.select`](/foldy/ru/docs/reference/frame/Frame.select.md) · [`Frame.join`](/foldy/ru/docs/reference/frame/Frame.join.md) · [`Frame.collect`](/foldy/ru/docs/reference/frame/Frame.collect.md) · [`Frame.local`](/foldy/ru/docs/reference/frame/Frame.local.md)
