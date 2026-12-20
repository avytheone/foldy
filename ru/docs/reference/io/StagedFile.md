# StagedFile

`@foldy/io` · type

Временный путь для драйвера и приёмник байтов для записи потоком. Выберите один и закончите запись до выхода из функции `publish`. Использовать их за её пределами нельзя.

```ts
import type { StagedFile } from "@foldy/io"
```

## TypeScript

```ts
interface StagedFile {
    readonly path: string;
    readonly sink: Sink.Sink<void, Uint8Array, never, WriteError>;
}
```

- [`StagedFile.path`](/foldy/ru/docs/reference/io/StagedFile/#member-path) — Временный путь для нативной записи. Используйте его только внутри функции подготовки. За публикацию отвечает `FileWriterService.publish`.
- [`StagedFile.sink`](/foldy/ru/docs/reference/io/StagedFile/#member-sink) — Байтовый приёмник для того же временного файла. Выберите один способ записи результата — этот приёмник или нативную запись по пути.

### Другие пути импорта

- `import type { StagedFile } from "@foldy/io/files"` · `StagedFile`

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

## См. также

- [Запись CSV и JSONL](/foldy/ru/docs/destinations.md)

[`FileWriterService`](/foldy/ru/docs/reference/io/FileWriterService.md) · [`FileWriter.sink`](/foldy/ru/docs/reference/io/FileWriter.sink.md) · [`WriteError`](/foldy/ru/docs/reference/io/WriteError.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/io/src/file-writer.ts#L10)
