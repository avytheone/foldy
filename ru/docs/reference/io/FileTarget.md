# FileTarget

`@foldy/io` · type

Локальный `path` и обязательный режим `mode`. Значение `"create"` защищает от перезаписи, `"replace"` допускает её. Формат файла здесь не хранится.

```ts
import type { FileTarget } from "@foldy/io"
```

## TypeScript

```ts
type FileTarget = Pick<Frame.Target, "path" | "mode">;
```

```ts
path: string
mode: "replace" | "create"
```

- [`FileTarget.path`](/foldy/ru/docs/reference/io/FileTarget/#member-path) — Локальный путь назначения, заданный при вызове. Относительный путь отсчитывается от рабочего каталога.
- [`FileTarget.mode`](/foldy/ru/docs/reference/io/FileTarget/#member-mode) — В режиме `create` существующий файл вызывает `Frame.TargetExists`. Режим `replace` допускает замену в момент публикации.

### Другие пути импорта

- `import type { FileTarget } from "@foldy/io/files"` · `FileTarget`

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

[`Frame.Target`](/foldy/ru/docs/reference/frame/Frame.Target.md) · [`FileWriter.sink`](/foldy/ru/docs/reference/io/FileWriter.sink.md) · [`Frame`](/foldy/ru/docs/reference/frame/Frame.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/io/src/file-writer.ts#L6)
