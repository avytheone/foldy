# Сохранить итоги силами Polars

Движок создаёт файл Parquet. Отдельный запрос проверяет обе строки в нём.

[Подготовка](/foldy/ru/docs/start.md). Запустите из корня репозитория.

```sh
bun packages/polars/examples/write-parquet.ts
```

[polars/examples/write-parquet.ts](https://github.com/avytheone/foldy/blob/main/packages/polars/examples/write-parquet.ts)

```ts
import assert from "node:assert/strict"
import { join } from "node:path"
import { Effect, FileSystem, Layer } from "effect"
import { Frame } from "@foldy/frame"
import { Parquet } from "@foldy/io"
import { NodeFiles } from "@foldy/io/node"
import { Polars } from "@foldy/polars"
import pl from "nodejs-polars"

const example = Effect.gen(function*() {
  const fs = yield* FileSystem.FileSystem
  const dir = yield* fs.makeTempDirectoryScoped()
  const source = join(dir, "sales.parquet")
  const output = join(dir, "sold.parquet")
  yield* Effect.try(() => pl.DataFrame({ title: ["Relay", "Orbit", "Relay"], units: [2, 2, 1] })
    .withColumns(pl.col("units").cast(pl.Float64)).writeParquet(source))

  const sales = Parquet.scan<{ title: string; units: number }>(source, { title: true, units: true })
  const report = sales.pipe(
    Frame.groupBy($ => ({ title: $.title })),
    Frame.summarize($ => ({ sold: Frame.sum($.units) })),
  )
  // The write stays in Polars. Only the verification query returns rows to this program.
  yield* report.pipe(Frame.write(Parquet.target(output)))
  const saved = Parquet.scan<{ title: string; sold: number }>(output, { title: true, sold: true })
  const rows = yield* saved.pipe(Frame.orderBy($ => [$.title.asc()]), Frame.collect)
  assert.deepEqual(rows, [{ title: "Orbit", sold: 2 }, { title: "Relay", sold: 3 }])
  return rows
})

const live = Layer.merge(Polars.layer, NodeFiles.layerFileSystem)
console.table(await Effect.runPromise(example.pipe(Effect.scoped, Effect.provide(live))))
```

Polars — движок, который может прочитать файл, отобрать нужные строки и сгруппировать их до передачи результата программе. Особенно полезен, когда вход большой, а ответ помещается в небольшую таблицу.

[Polars и Parquet](/foldy/ru/docs/polars.md)

## API в коде

[`Parquet.scan`](/foldy/ru/docs/reference/io/Parquet.scan.md) · [`Frame.groupBy`](/foldy/ru/docs/reference/frame/Frame.groupBy.md) · [`Frame.summarize`](/foldy/ru/docs/reference/frame/Frame.summarize.md) · [`Frame.sum`](/foldy/ru/docs/reference/frame/Frame.sum.md) · [`Frame.write`](/foldy/ru/docs/reference/frame/Frame.write.md) · [`Parquet.target`](/foldy/ru/docs/reference/io/Parquet.target.md) · [`Frame.orderBy`](/foldy/ru/docs/reference/frame/Frame.orderBy.md) · [`expr.asc`](/foldy/ru/docs/reference/frame/expr.asc.md) · [`Frame.collect`](/foldy/ru/docs/reference/frame/Frame.collect.md) · [`Polars.layer`](/foldy/ru/docs/reference/polars/Polars.layer.md) · [`NodeFiles.layerFileSystem`](/foldy/ru/docs/reference/io/node/NodeFiles.layerFileSystem.md)
