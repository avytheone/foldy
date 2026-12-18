# Найти ошибочную строку

В третьей строке нет units. После исправления в отчёте одна копия Orbit и три Relay.

[Подготовка](/foldy/ru/docs/start.md). Запустите из корня репозитория.

```sh
bun packages/io/examples/jsonl-report.ts
```

[io/examples/jsonl-report.ts](https://github.com/avytheone/foldy/blob/main/packages/io/examples/jsonl-report.ts)

```ts
import { join } from "node:path"
import { Effect, FileSystem, Layer, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Source } from "@foldy/io"
import { NodeFiles } from "@foldy/io/node"

const Sale = Schema.Struct({ title: Schema.String, units: Schema.Finite })
const daily = (path: string) => Source.jsonl(path, { schema: Sale }).pipe(
  Frame.groupBy($ => ({ title: $.title })),
  Frame.summarize($ => ({ sold: Frame.sum($.units) })),
  Frame.orderBy($ => [$.title.asc()]),
  Frame.collect,
  Effect.catchTag("RecordError", error => Effect.succeed({
    reason: error.reason, line: error.address.record,
  })),
)

const example = Effect.gen(function*() {
  const fs = yield* FileSystem.FileSystem
  const dir = yield* fs.makeTempDirectoryScoped()
  const path = join(dir, "till.jsonl")
  const start = '{"title":"Relay","units":2}\n{"title":"Orbit","units":1}\n'
  yield* fs.writeFileString(path, start + '{"title":"Relay"}\n')
  const problem = yield* daily(path)
  yield* fs.writeFileString(path, start + '{"title":"Relay","units":1}\n')
  return { problem, corrected: yield* daily(path) }
})

const live = Layer.merge(Frame.local, NodeFiles.layerFileSystem)
console.log(await Effect.runPromise(example.pipe(Effect.scoped, Effect.provide(live))))
```

В JSON Lines каждая строка содержит отдельное значение JSON. В журнале событий удобно читать по одному объекту и проверять его по схеме — правилам для полей и типов, которые ждёт программа. Так можно указать на конкретную ошибочную строку.

[Чтение JSON Lines](/foldy/ru/docs/io.md)

## API в коде

[`Source.jsonl`](/foldy/ru/docs/reference/io/Source.jsonl.md) · [`Frame.groupBy`](/foldy/ru/docs/reference/frame/Frame.groupBy.md) · [`Frame.summarize`](/foldy/ru/docs/reference/frame/Frame.summarize.md) · [`Frame.sum`](/foldy/ru/docs/reference/frame/Frame.sum.md) · [`Frame.orderBy`](/foldy/ru/docs/reference/frame/Frame.orderBy.md) · [`expr.asc`](/foldy/ru/docs/reference/frame/expr.asc.md) · [`Frame.collect`](/foldy/ru/docs/reference/frame/Frame.collect.md) · [`Frame.local`](/foldy/ru/docs/reference/frame/Frame.local.md) · [`NodeFiles.layerFileSystem`](/foldy/ru/docs/reference/io/node/NodeFiles.layerFileSystem.md)
