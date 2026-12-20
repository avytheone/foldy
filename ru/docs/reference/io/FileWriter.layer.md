# FileWriter.layer

`@foldy/io` · value

Строит стандартный сервис публикации файла из `FileSystem` и `Path` библиотеки Effect. Для Bun и Node.js слой `NodeFiles.layerWriter` предоставляет обе зависимости.

```ts
import { FileWriter } from "@foldy/io"
```

```text
FileWriter.layer.pipe(Layer.provide(services))
```

## TypeScript

```ts
Layer.Layer<FileWriter, never, FileSystem.FileSystem | Path.Path>
```

### Другие пути импорта

- `import { FileWriter } from "@foldy/io/files"` · `FileWriter.layer`

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect, FileSystem, Layer, Path, Stream } from "effect"
import { FileWriter } from "@foldy/io"
import { NodeFiles } from "@foldy/io/node"

const services = Layer.merge(Path.layer, NodeFiles.layerFileSystem)
const live = FileWriter.layer.pipe(Layer.provideMerge(services))
const demo = Effect.gen(function* () {
  const fs = yield* FileSystem.FileSystem
  const path = (yield* fs.makeTempDirectoryScoped()) + "/status"
  const write = (value: string) => Stream.make(value).pipe(
    Stream.encodeText,
    Stream.run(FileWriter.sink({ path, mode: "replace" })),
  )
  yield* write("pending")
  yield* write("ready")
  return yield* fs.readFileString(path)
})
const run = demo.pipe(Effect.scoped, Effect.provide(live))
console.log(JSON.stringify(await Effect.runPromise(run)))
```

Результат

```json
"ready"
```

## Поведение

Если программе нужен только сервис записи, достаточно `Layer.provide`. Здесь `Layer.provideMerge` сохраняет и доступ к `FileSystem`, чтобы программа могла создать временную папку и прочитать файл после замены.

Встроенный сервис сначала записывает данные рядом с местом назначения. Для `create` он создаёт жёсткую ссылку, для `replace` переименовывает файл. Временная папка удаляется при освобождении ресурса. Файловая система должна поддерживать выбранную операцию. Очистка может дать ошибку уже после публикации, поэтому перед повтором проверьте результат.

## См. также

- [Запись CSV и JSONL](/foldy/ru/docs/destinations.md)

[`FileWriter`](/foldy/ru/docs/reference/io/FileWriter.md) · [`NodeFiles.layerWriter`](/foldy/ru/docs/reference/io/node/NodeFiles.layerWriter.md) · [`FileWriterService`](/foldy/ru/docs/reference/io/FileWriterService.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/io/src/file-writer.ts#L62)
