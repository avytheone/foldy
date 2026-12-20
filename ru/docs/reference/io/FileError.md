# FileError

`@foldy/io` · type

Ошибки механизма публикации файла. К этому объединению могут добавиться ошибки переданной функции подготовки данных.

```ts
import type { FileError } from "@foldy/io"
```

## TypeScript

```ts
type FileError = Frame.InvalidPlan | Frame.TargetExists | WriteError;
```

```ts
message: string
_tag: "InvalidPlan" | "TargetExists" | "WriteError"
```

- [`FileError._tag`](/foldy/ru/docs/reference/io/FileError/#member-_tag) — По этому полю `Effect.catchTag` выбирает обработчик. Используйте литерал из типа.
- [`FileError.message`](/foldy/ru/docs/reference/io/FileError/#member-message) — Текст для диагностики. В программе выбирайте обработчик по тегу и структурированным полям.

### Другие пути импорта

- `import type { FileError } from "@foldy/io/files"` · `FileError`

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect, FileSystem, Stream } from "effect"
import { FileWriter, WriteError, type FileError } from "@foldy/io"
import { NodeFiles } from "@foldy/io/node"

const demo = Effect.gen(function* () {
  const fs = yield* FileSystem.FileSystem
  const dir = yield* fs.makeTempDirectoryScoped()
  const file = FileWriter.sink({ path: dir + "/absent/a", mode: "create" })
  const error: FileError = yield* Effect.flip(Stream.run(Stream.empty, file))
  return error instanceof WriteError ? error.operation : error._tag
})
const run = demo.pipe(Effect.scoped, Effect.provide(NodeFiles.layer))
console.log(JSON.stringify(await Effect.runPromise(run)))
```

Результат

```json
"stage"
```

## См. также

- [Запись CSV и JSONL](/foldy/ru/docs/destinations.md)

[`Frame.InvalidPlan`](/foldy/ru/docs/reference/frame/Frame.InvalidPlan.md) · [`Frame.TargetExists`](/foldy/ru/docs/reference/frame/Frame.TargetExists.md) · [`WriteError`](/foldy/ru/docs/reference/io/WriteError.md) · [`Frame`](/foldy/ru/docs/reference/frame/Frame.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/io/src/file-writer.ts#L7)
