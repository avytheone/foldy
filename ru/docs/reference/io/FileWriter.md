# FileWriter

`@foldy/io` · class

Сервис Effect для публикации подготовленного файла. Доступен через `@foldy/io` и `@foldy/io/files`.

```ts
import { FileWriter } from "@foldy/io"
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect, FileSystem, Stream } from "effect"
import { FileWriter, type FileWriterService, type StagedFile } from "@foldy/io"
import { NodeFiles } from "@foldy/io/node"

const demo = Effect.gen(function* () {
  const fs = yield* FileSystem.FileSystem
  const path = (yield* fs.makeTempDirectoryScoped()) + "/note"
  const writer: FileWriterService = yield* FileWriter
  yield* writer.publish({ path, mode: "create" }, (file: StagedFile) =>
    Stream.make("done").pipe(Stream.encodeText, Stream.run(file.sink)))
  return yield* fs.readFileString(path)
})
const run = demo.pipe(Effect.scoped, Effect.provide(NodeFiles.layer))
console.log(JSON.stringify(await Effect.runPromise(run)))
```

Результат

```json
"done"
```

## Поведение

Встроенный сервис сначала записывает данные рядом с местом назначения. Для `create` он создаёт жёсткую ссылку, для `replace` переименовывает файл. Временная папка удаляется при освобождении ресурса. Файловая система должна поддерживать выбранную операцию. Очистка может дать ошибку уже после публикации, поэтому перед повтором проверьте результат.

## TypeScript

Ключ сервиса Effect. Используйте `yield* FileWriter` в `Effect.gen`.

### Другие пути импорта

- `import { FileWriter } from "@foldy/io/files"` · `FileWriter`

## См. также

- [Запись CSV и JSONL](/foldy/ru/docs/destinations.md)

[`FileWriterService`](/foldy/ru/docs/reference/io/FileWriterService.md) · [`FileWriter.layer`](/foldy/ru/docs/reference/io/FileWriter.layer.md) · [`FileWriter.sink`](/foldy/ru/docs/reference/io/FileWriter.sink.md) · [`FileWriter.make`](/foldy/ru/docs/reference/io/FileWriter.make.md) · [`FileWriter.of`](/foldy/ru/docs/reference/io/FileWriter.of.md) · [`NodeFiles.layerWriter`](/foldy/ru/docs/reference/io/node/NodeFiles.layerWriter.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/io/src/file-writer.ts#L61)
