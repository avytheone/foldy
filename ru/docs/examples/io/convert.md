# Вывести заказ в CSV

Название с запятой проходит обратное чтение. Повторная попытка создания файла даёт TargetExists.

[Подготовка](/foldy/ru/docs/start.md). Запустите из корня репозитория.

```sh
bun packages/io/examples/convert.ts
```

[io/examples/convert.ts](https://github.com/avytheone/foldy/blob/main/packages/io/examples/convert.ts)

```ts
import { deepStrictEqual } from "node:assert"
import { join } from "node:path"
import { Effect, FileSystem, Layer, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Destination, Source } from "@foldy/io"
import { NodeFiles } from "@foldy/io/node"

const JsonRow = Schema.Struct({ title: Schema.String, copies: Schema.Finite })
const CsvRow = Schema.Struct({ title: Schema.String, copies: Schema.FiniteFromString })

export const exportList = (from: string, to: string) => Source.jsonl(from, { schema: JsonRow }).pipe(
  Frame.where($ => $.copies.lt(3)),
  Frame.run(Destination.csv(to, { schema: CsvRow, columns: ["title", "copies"] })),
)

const example = Effect.gen(function*() {
  const fs = yield* FileSystem.FileSystem
  const dir = yield* fs.makeTempDirectoryScoped()
  const input = join(dir, "stock.jsonl")
  const output = join(dir, "reorder.csv")
  yield* fs.writeFileString(input, '{"title":"Dunes","copies":6}\n{"title":"Relay, Live","copies":1}\n')
  yield* exportList(input, output)
  const saved = yield* Source.csv(output, { schema: CsvRow }).pipe(Frame.collect)
  deepStrictEqual(saved, [{ title: "Relay, Live", copies: 1 }])
  const secondRun = yield* exportList(input, output).pipe(Effect.flip)
  return { csv: yield* fs.readFileString(output), secondRun: secondRun._tag }
})

const live = Layer.merge(Frame.local, NodeFiles.layer)
console.log(await Effect.runPromise(example.pipe(Effect.scoped, Effect.provide(live))))
```

Кодировщик превращает строки в байты. Приёмник передаёт их по назначению. Для клиента, готового читать по частям, подойдёт поток. Если читатели должны увидеть только готовый отчёт, предусмотрите публикацию целого файла.

[Запись CSV и JSONL](/foldy/ru/docs/destinations.md)

## API в коде

[`Source.jsonl`](/foldy/ru/docs/reference/io/Source.jsonl.md) · [`Frame.where`](/foldy/ru/docs/reference/frame/Frame.where.md) · [`expr.lt`](/foldy/ru/docs/reference/frame/expr.lt.md) · [`Frame.run`](/foldy/ru/docs/reference/frame/Frame.run.md) · [`Destination.csv`](/foldy/ru/docs/reference/io/Destination.csv.md) · [`Source.csv`](/foldy/ru/docs/reference/io/Source.csv.md) · [`Frame.collect`](/foldy/ru/docs/reference/frame/Frame.collect.md) · [`Frame.local`](/foldy/ru/docs/reference/frame/Frame.local.md) · [`NodeFiles.layer`](/foldy/ru/docs/reference/io/node/NodeFiles.layer.md)
