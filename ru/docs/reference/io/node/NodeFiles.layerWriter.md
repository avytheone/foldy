# NodeFiles.layerWriter

`@foldy/io/node` · value

Предоставляет `FileWriter`, оставляя его зависимости внутри слоя. В паре с `Frame.local` подходит для записи локального фрейма в файл. Для чтения пути отдельно нужна файловая система.

```ts
import { NodeFiles } from "@foldy/io/node"
```

## TypeScript

```ts
Layer.Layer<FileWriter, never, never>
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { mkdtemp, readFile, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { Effect, Stream } from "effect"
import { FileWriter, type FileTarget } from "@foldy/io"
import { NodeFiles } from "@foldy/io/node"

const dir = await mkdtemp(join(tmpdir(), "foldy-"))
try {
  const file: FileTarget = { path: join(dir, "text"), mode: "create" }
  const write = Stream.make("hello").pipe(
    Stream.encodeText,
    Stream.run(FileWriter.sink(file)),
    Effect.provide(NodeFiles.layerWriter),
  )
  await Effect.runPromise(write)
  console.log(JSON.stringify(await readFile(file.path, "utf8")))
} finally {
  await rm(dir, { recursive: true })
}
```

Результат

```json
"hello"
```

## См. также

- [Запись CSV и JSONL](/foldy/ru/docs/destinations.md)

[`NodeFiles.layer`](/foldy/ru/docs/reference/io/node/NodeFiles.layer.md) · [`FileWriter.layer`](/foldy/ru/docs/reference/io/FileWriter.layer.md) · [`Destination.csv`](/foldy/ru/docs/reference/io/Destination.csv.md) · [`FileWriter`](/foldy/ru/docs/reference/io/FileWriter.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/io/src/node.ts#L13)
