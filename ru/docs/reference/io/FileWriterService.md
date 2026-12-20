# FileWriterService

`@foldy/io` · type

Реализуйте `publish(target, stage)` так, чтобы данные стали видны только после успеха функции записи. Сохраните результат, ошибки и требования этой функции.

```ts
import type { FileWriterService } from "@foldy/io"
```

## TypeScript

```ts
interface FileWriterService {
    readonly publish: <A, E, R>(target: FileTarget, stage: (file: StagedFile) => Effect.Effect<A, E, R>) => Effect.Effect<A, E | FileError, R>;
}
```

- [`FileWriterService.publish`](/foldy/ru/docs/reference/io/FileWriterService/#member-publish) — Запишите данные через переданный `StagedFile`. После публикации сервис вернёт результат функции записи. Ошибка очистки возможна уже после появления файла. Перед повтором проверьте назначение.

### Другие пути импорта

- `import type { FileWriterService } from "@foldy/io/files"` · `FileWriterService`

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

## См. также

- [Запись CSV и JSONL](/foldy/ru/docs/destinations.md)

[`FileWriter`](/foldy/ru/docs/reference/io/FileWriter.md) · [`StagedFile`](/foldy/ru/docs/reference/io/StagedFile.md) · [`FileTarget`](/foldy/ru/docs/reference/io/FileTarget.md) · [`FileError`](/foldy/ru/docs/reference/io/FileError.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/io/src/file-writer.ts#L15)
