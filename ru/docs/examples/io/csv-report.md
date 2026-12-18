# Прочитать CSV поставщика

Запятая внутри кавычек остаётся частью названия. Запрос даёт те же остатки, что и на массиве.

[Подготовка](/foldy/ru/docs/start.md). Запустите из корня репозитория.

```sh
bun packages/io/examples/csv-report.ts
```

[io/examples/csv-report.ts](https://github.com/avytheone/foldy/blob/main/packages/io/examples/csv-report.ts)

```ts
import { deepStrictEqual } from "node:assert"
import { join } from "node:path"
import { Effect, FileSystem, Layer, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Source } from "@foldy/io"
import { NodeFiles } from "@foldy/io/node"

// A blank inventory cell means nobody counted. Reject it before converting to a number.
const Count = Schema.String.check(Schema.isPattern(/^\d+$/)).pipe(Schema.decodeTo(Schema.FiniteFromString))
const Stock = Schema.Struct({ title: Schema.String, copies: Count })

const low = <E, R>(stock: Frame<typeof Stock.Type, E, R>) => stock.pipe(
  Frame.where($ => $.copies.lt(3)),
  Frame.orderBy($ => [$.copies.asc(), $.title.asc()]),
  Frame.collect,
)

const example = Effect.gen(function*() {
  const fs = yield* FileSystem.FileSystem
  const dir = yield* fs.makeTempDirectoryScoped()
  const path = join(dir, "stock.csv")
  yield* fs.writeFileString(path, 'title,copies\r\nOrbit,2\r\n"Relay, Live",1\r\nDunes,6\r\n')
  const rows = yield* low(Source.csv(path, { schema: Stock }))
  const reference = yield* low(Frame.fromRows([
    { title: "Orbit", copies: 2 }, { title: "Relay, Live", copies: 1 }, { title: "Dunes", copies: 6 },
  ]))
  deepStrictEqual(rows, reference)
  return rows
})

const live = Layer.merge(Frame.local, NodeFiles.layerFileSystem)
console.table(await Effect.runPromise(example.pipe(Effect.scoped, Effect.provide(live))))
```

Прочитаем остатки из файла, преобразуем текст в числа и оставим товары, которых меньше трёх. В названии одного товара есть запятая, а пустая ячейка с количеством означает, что пересчёта ещё не было.

[Чтение CSV](/foldy/ru/docs/csv.md)

## API в коде

[`Frame.where`](/foldy/ru/docs/reference/frame/Frame.where.md) · [`expr.lt`](/foldy/ru/docs/reference/frame/expr.lt.md) · [`Frame.orderBy`](/foldy/ru/docs/reference/frame/Frame.orderBy.md) · [`expr.asc`](/foldy/ru/docs/reference/frame/expr.asc.md) · [`Frame.collect`](/foldy/ru/docs/reference/frame/Frame.collect.md) · [`Source.csv`](/foldy/ru/docs/reference/io/Source.csv.md) · [`Frame.fromRows`](/foldy/ru/docs/reference/frame/Frame.fromRows.md) · [`Frame.local`](/foldy/ru/docs/reference/frame/Frame.local.md) · [`NodeFiles.layerFileSystem`](/foldy/ru/docs/reference/io/node/NodeFiles.layerFileSystem.md)
