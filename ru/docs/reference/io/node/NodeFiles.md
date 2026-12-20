# NodeFiles

`@foldy/io/node` · namespace

Слои для чтения по пути и публикации файлов в Node.js и Bun. Импортируйте из `@foldy/io/node`.

```ts
import { NodeFiles } from "@foldy/io/node"
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect, FileSystem, Layer, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Destination, Source } from "@foldy/io"
import { NodeFiles } from "@foldy/io/node"

const schema = Schema.Struct({ n: Schema.Number })
const demo = Effect.gen(function* () {
  const fs = yield* FileSystem.FileSystem
  const path = (yield* fs.makeTempDirectoryScoped()) + "/events.jsonl"
  const input = Frame.fromRows([{ n: 3 }])
  yield* Frame.run(input, Destination.jsonl(path, { schema }))
  return yield* Frame.collect(Source.jsonl(path, { schema }))
})
const live = Layer.merge(Frame.local, NodeFiles.layer)
const result = await Effect.runPromise(demo.pipe(
  Effect.scoped, Effect.provide(live),
))
console.log(JSON.stringify(result))
```

Результат

```json
[{"n":3}]
```

## TypeScript

[`NodeFiles.layerFileSystem`](/foldy/ru/docs/reference/io/node/NodeFiles.layerFileSystem.md) · [`NodeFiles.layerWriter`](/foldy/ru/docs/reference/io/node/NodeFiles.layerWriter.md) · [`NodeFiles.layer`](/foldy/ru/docs/reference/io/node/NodeFiles.layer.md)

## См. также

- [Сервисы и слои](/foldy/ru/docs/layers.md)

[`NodeFiles.layer`](/foldy/ru/docs/reference/io/node/NodeFiles.layer.md) · [`NodeFiles.layerFileSystem`](/foldy/ru/docs/reference/io/node/NodeFiles.layerFileSystem.md) · [`NodeFiles.layerWriter`](/foldy/ru/docs/reference/io/node/NodeFiles.layerWriter.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/io/src/node.ts#L9)
