# Отфильтровать строки и вычислить столбец

Выгрузим запросы, которые заняли больше 100 мс. Сначала покажем самые большие превышения, внутренний код региона уберём. После [настройки](/foldy/ru/docs/start.md) сохраните файл `slow.ts` и выполните `bun slow.ts`.

## Соберите выгрузку по шагам

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const requests = Frame.fromRows([
  { id: 11, ms: 175, region: "east" },
  { id: 12, ms: 100, region: "west" },
  { id: 13, ms: 120, region: "east" },
])
const budget = 100
const measured = requests.pipe(Frame.derive($ => ({
  over: $.ms.sub(budget),
})))
const slow = measured.pipe(Frame.where($ => $.over.gt(0)))
const exportRows = slow.pipe(
  Frame.orderBy($ => [$.over.desc(), $.id.asc()]),
  Frame.select($ => ({ request: $.id, extraMs: $.over })),
)
type ExportRow = Frame.Row<typeof exportRows>
const rows: readonly ExportRow[] = await Effect.runPromise(
  Frame.collect(exportRows).pipe(Effect.provide(Frame.local)),
)
console.log(JSON.stringify(rows))
```

```json
[{"request":11,"extraMs":75},{"request":13,"extraMs":20}]
```

| Шаг | Поля результата | Что проверить |
| --- | --- | --- |
| `measured` | `id`, `ms`, `region` и `over: number` | 75, 0, 20 |
| `slow` | Те же поля | Запрос 12 уложился ровно в лимит. |
| `exportRows` | `request: number`, `extraMs: number` | Две строки, порядок при равенстве задан явно |

`Frame.derive` сохраняет входные поля. На следующем шаге `over` доступен как обычное числовое выражение. `Frame.where` отбирает строки. `Frame.select` перечисляет все поля, которые увидит получатель. Если перенести проекцию перед сортировкой, поля `id` и `over` исчезнут. TypeScript подскажет, где понадобятся новые имена.

## Проверьте граничные случаи

Замените `gt(0)` на `gte(0)`, чтобы включить запросы ровно на границе. Задайте лимит 175 с исходным строгим сравнением и получите пустой массив. Если длительность может отсутствовать, [посчитайте пропуски](/foldy/ru/docs/missing-values.md), прежде чем полагаться на список.

Для записи файла передайте `exportRows` прямо в [назначение CSV](/foldy/ru/docs/destinations.md). Для ежедневных уведомлений [вынесите правило](/foldy/ru/docs/reuse-transform.md), чтобы тесты и рабочий код применяли его одинаково.

## API в коде

[`Frame.fromRows`](/foldy/ru/docs/reference/frame/Frame.fromRows.md) · [`Frame.derive`](/foldy/ru/docs/reference/frame/Frame.derive.md) · [`expr.sub`](/foldy/ru/docs/reference/frame/expr.sub.md) · [`Frame.where`](/foldy/ru/docs/reference/frame/Frame.where.md) · [`expr.gt`](/foldy/ru/docs/reference/frame/expr.gt.md) · [`Frame.orderBy`](/foldy/ru/docs/reference/frame/Frame.orderBy.md) · [`expr.desc`](/foldy/ru/docs/reference/frame/expr.desc.md) · [`expr.asc`](/foldy/ru/docs/reference/frame/expr.asc.md) · [`Frame.select`](/foldy/ru/docs/reference/frame/Frame.select.md) · [`Frame.Row`](/foldy/ru/docs/reference/frame/Frame.Row.md) · [`Frame.collect`](/foldy/ru/docs/reference/frame/Frame.collect.md) · [`Frame.local`](/foldy/ru/docs/reference/frame/Frame.local.md)
