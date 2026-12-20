# FileWriter.sink

`@foldy/io` · function

Пишет поток байтов во временный файл, закрывает и публикует его. Нужен сервис `FileWriter`. Приёмник возвращает `void`.

```ts
import { FileWriter } from "@foldy/io"
```

```text
FileWriter.sink({ path, mode: "create" })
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

## Поведение

Передайте локальный путь и режим явно. Пустой поток может создать пустой файл. Неверные параметры дают `Frame.InvalidPlan`, конфликт имён при создании — `Frame.TargetExists`, ошибки файловой системы — `WriteError`.

Встроенный сервис сначала записывает данные рядом с местом назначения. Для `create` он создаёт жёсткую ссылку, для `replace` переименовывает файл. Временная папка удаляется при освобождении ресурса. Файловая система должна поддерживать выбранную операцию. Очистка может дать ошибку уже после публикации, поэтому перед повтором проверьте результат.

## TypeScript

```ts
({ path, mode }: FileTarget): Sink.Sink<void, Uint8Array, never, FileError, FileWriter>
```

### Другие пути импорта

- `import { FileWriter } from "@foldy/io/files"` · `FileWriter.sink`

## См. также

- [Запись CSV и JSONL](/foldy/ru/docs/destinations.md)

[`FileWriter.layer`](/foldy/ru/docs/reference/io/FileWriter.layer.md) · [`FileTarget`](/foldy/ru/docs/reference/io/FileTarget.md) · [`FileError`](/foldy/ru/docs/reference/io/FileError.md) · [`FileWriter`](/foldy/ru/docs/reference/io/FileWriter.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/io/src/file-writer.ts#L65)
