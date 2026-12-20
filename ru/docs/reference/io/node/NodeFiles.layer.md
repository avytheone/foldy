# NodeFiles.layer

`@foldy/io/node` · value

Предоставляет `FileSystem` и `FileWriter` поверх одной файловой системы. Подходит для преобразований с чтением и записью файлов в одном Effect.

```ts
import { NodeFiles } from "@foldy/io/node"
```

```text
Layer.merge(Frame.local, NodeFiles.layer)
```

## TypeScript

```ts
Layer.Layer<FileWriter | FileSystem, never, never>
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

## См. также

- [Сервисы и слои](/foldy/ru/docs/layers.md)

- [Вывести заказ в CSV](/foldy/ru/docs/examples/io/convert.md)
- [Сверить четыре источника](/foldy/ru/docs/examples/stats/source-parity.md)

[`NodeFiles.layerWriter`](/foldy/ru/docs/reference/io/node/NodeFiles.layerWriter.md) · [`NodeFiles.layerFileSystem`](/foldy/ru/docs/reference/io/node/NodeFiles.layerFileSystem.md) · [`FileWriter`](/foldy/ru/docs/reference/io/FileWriter.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/io/src/node.ts#L15)
