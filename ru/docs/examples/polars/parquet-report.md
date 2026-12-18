# Перенести отчёт на Parquet

Именованное правило исключает чек с нулевым количеством. Оба исполнителя вернут три копии Relay и две Orbit.

[Подготовка](/foldy/ru/docs/start.md). Запустите из корня репозитория.

```sh
bun packages/polars/examples/parquet-report.ts
```

[polars/examples/parquet-report.ts](https://github.com/avytheone/foldy/blob/main/packages/polars/examples/parquet-report.ts)

```ts
import assert from "node:assert/strict"
import { join } from "node:path"
import { Effect, FileSystem, Layer, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Parquet } from "@foldy/io"
import { NodeFiles } from "@foldy/io/node"
import { Polars } from "@foldy/polars"
import pl from "nodejs-polars"

// The query only needs title and units. The receipt number stays in the archive.
const sales = [
  { title: "Relay", units: 2, receipt: "r01" },
  { title: "Orbit", units: 2, receipt: "r02" },
  { title: "Relay", units: 1, receipt: "r03" },
  { title: "Mono", units: 0, receipt: "r04" },
]
type Sale = Pick<typeof sales[number], "title" | "units">

class Paid extends Frame.Filter("side-b/Paid", {
  requires: { units: Schema.Number },
  where: $ => $.units.gt(0),
}) {}

const report = <E, R>(source: Frame<Sale, E, R>) => source.pipe(
  Frame.where(Paid),
  Frame.groupBy($ => ({ title: $.title })),
  Frame.summarize($ => ({ sold: Frame.sum($.units) })),
  Frame.orderBy($ => [$.sold.desc(), $.title.asc()]),
)

const example = Effect.gen(function*() {
  const local = yield* report(Frame.fromRows(sales)).pipe(Frame.collect, Effect.provide(Frame.local))
  const fs = yield* FileSystem.FileSystem
  const dir = yield* fs.makeTempDirectoryScoped()
  const path = join(dir, "sales.parquet")
  yield* Effect.try(() => pl.DataFrame(sales).withColumns(pl.col("units").cast(pl.Float64)).writeParquet(path))
  const archive = Parquet.scan<Sale>(path, { title: true, units: true })
  const rows = yield* report(archive).pipe(Frame.collect)
  assert.deepEqual(rows, local)
  assert.deepEqual(rows, [{ title: "Relay", sold: 3 }, { title: "Orbit", sold: 2 }])
  return rows
})

const live = Layer.merge(Polars.layerReadOnly, NodeFiles.layerFileSystem)
console.table(await Effect.runPromise(example.pipe(Effect.scoped, Effect.provide(live))))
```

Polars — движок, который может прочитать файл, отобрать нужные строки и сгруппировать их до передачи результата программе. Особенно полезен, когда вход большой, а ответ помещается в небольшую таблицу.

[Polars и Parquet](/foldy/ru/docs/polars.md)

## API в коде

[`Frame.Filter`](/foldy/ru/docs/reference/frame/Frame.Filter.md) · [`expr.gt`](/foldy/ru/docs/reference/frame/expr.gt.md) · [`Frame.where`](/foldy/ru/docs/reference/frame/Frame.where.md) · [`Frame.groupBy`](/foldy/ru/docs/reference/frame/Frame.groupBy.md) · [`Frame.summarize`](/foldy/ru/docs/reference/frame/Frame.summarize.md) · [`Frame.sum`](/foldy/ru/docs/reference/frame/Frame.sum.md) · [`Frame.orderBy`](/foldy/ru/docs/reference/frame/Frame.orderBy.md) · [`expr.desc`](/foldy/ru/docs/reference/frame/expr.desc.md) · [`expr.asc`](/foldy/ru/docs/reference/frame/expr.asc.md) · [`Frame.fromRows`](/foldy/ru/docs/reference/frame/Frame.fromRows.md) · [`Frame.collect`](/foldy/ru/docs/reference/frame/Frame.collect.md) · [`Frame.local`](/foldy/ru/docs/reference/frame/Frame.local.md) · [`Parquet.scan`](/foldy/ru/docs/reference/io/Parquet.scan.md) · [`Polars.layerReadOnly`](/foldy/ru/docs/reference/polars/Polars.layerReadOnly.md) · [`NodeFiles.layerFileSystem`](/foldy/ru/docs/reference/io/node/NodeFiles.layerFileSystem.md)
