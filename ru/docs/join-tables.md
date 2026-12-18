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

[Соберите отчёт по двум CSV](/foldy/ru/docs/csv-report.md) и проверьте итоги после соединения. Подробнее об [изменении числа строк](/foldy/ru/docs/query-shape.md) и [ограничениях соединений Parquet](/foldy/ru/docs/polars.md).

## API в коде

[`Frame.fromRows`](/foldy/ru/docs/reference/frame/Frame.fromRows.md) · [`Frame.select`](/foldy/ru/docs/reference/frame/Frame.select.md) · [`Frame.join`](/foldy/ru/docs/reference/frame/Frame.join.md) · [`Frame.collect`](/foldy/ru/docs/reference/frame/Frame.collect.md) · [`Frame.local`](/foldy/ru/docs/reference/frame/Frame.local.md)
