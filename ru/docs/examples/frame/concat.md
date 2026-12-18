# Принять выгрузку после сбоя

Вторая версия заменяет чек 22. В итоге три чека, в одном из них две копии Orbit.

[Подготовка](/foldy/ru/docs/start.md). Запустите из корня репозитория.

```sh
bun packages/frame/examples/concat.ts
```

[frame/examples/concat.ts](https://github.com/avytheone/foldy/blob/main/packages/frame/examples/concat.ts)

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const till = Frame.fromRows([
  { id: 21, revision: 1, title: "Relay", units: 2 },
  { id: 22, revision: 1, title: "Orbit", units: 1 },
])

// The till was offline. The export repeats order 22 with a corrected quantity.
const upload = Frame.fromRows([
  { receipt: 22, version: 2, album: "Orbit", count: 2 },
  { receipt: 23, version: 1, album: "Dunes", count: 1 },
]).pipe(Frame.select($ => ({
  id: $.receipt, revision: $.version, title: $.album, units: $.count,
})))

const sales = Frame.concat(till, upload).pipe(
  Frame.orderBy($ => [$.revision.asc(), $.id.asc()]),
  Frame.dropDuplicates({ by: ["id"], keep: "last" }),
  Frame.orderBy($ => [$.id.asc()]),
)

console.table(await Effect.runPromise(Frame.collect(sales).pipe(Effect.provide(Frame.local))))
```

Объединение по строкам ставит одну партию данных под другой. Так из ежедневных выгрузок с одинаковыми столбцами собирают месяц. Если партии пересекаются, до подсчёта итогов решите, что считать повтором.

[Соединение и сравнение](/foldy/ru/docs/combine.md)

## API в коде

[`Frame.fromRows`](/foldy/ru/docs/reference/frame/Frame.fromRows.md) · [`Frame.select`](/foldy/ru/docs/reference/frame/Frame.select.md) · [`Frame.concat`](/foldy/ru/docs/reference/frame/Frame.concat.md) · [`Frame.orderBy`](/foldy/ru/docs/reference/frame/Frame.orderBy.md) · [`expr.asc`](/foldy/ru/docs/reference/frame/expr.asc.md) · [`Frame.dropDuplicates`](/foldy/ru/docs/reference/frame/Frame.dropDuplicates.md) · [`Frame.collect`](/foldy/ru/docs/reference/frame/Frame.collect.md) · [`Frame.local`](/foldy/ru/docs/reference/frame/Frame.local.md)
