# WriteError

`@foldy/io` · class

Сбой файловой системы при подготовке, записи, публикации или очистке. Проверьте `file`, `operation` и `cause`.

```ts
import { WriteError } from "@foldy/io"
```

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

## Поведение

При `stage` проверьте родительскую папку и права. При `write` проверьте место записи. При `publish` проверьте поддержку переименования или ссылок. Ошибка кодирования схемы относится к `RecordError`. Конфликт имён при создании даёт `Frame.TargetExists`.

Встроенный сервис сначала записывает данные рядом с местом назначения. Для `create` он создаёт жёсткую ссылку, для `replace` переименовывает файл. Временная папка удаляется при освобождении ресурса. Файловая система должна поддерживать выбранную операцию. Очистка может дать ошибку уже после публикации, поэтому перед повтором проверьте результат.

## TypeScript

```ts
new (args: { readonly file: string; readonly operation: "stage" | "write" | "publish" | "cleanup"; readonly cause: unknown; }): WriteError
```

```ts
message: string
cause: unknown
_tag: "WriteError"
file: string
operation: "write" | "stage" | "publish" | "cleanup"
```

- [`WriteError._tag`](/foldy/ru/docs/reference/io/WriteError/#member-_tag) — По этому полю `Effect.catchTag` выбирает обработчик. Используйте литерал из типа.
- [`WriteError.message`](/foldy/ru/docs/reference/io/WriteError/#member-message) — Текст для диагностики. В программе выбирайте обработчик по тегу и структурированным полям.
- [`WriteError.cause`](/foldy/ru/docs/reference/io/WriteError/#member-cause) — Исходная ошибка. Перед разбором уточните тип значения. В нём могут быть входные данные или локальные пути.
- [`WriteError.file`](/foldy/ru/docs/reference/io/WriteError/#member-file) — Запрошенный путь назначения, в том числе при работе через временный файл.
- [`WriteError.operation`](/foldy/ru/docs/reference/io/WriteError/#member-operation) — Показывает этап подготовки, записи, публикации или очистки. При `WriteError.cleanup` новый файл уже может быть доступен. Проверьте его перед повторной попыткой.

## Диагностика

- [`WriteError.stage`](/foldy/ru/docs/troubleshooting/#WriteError.stage) — Существует ли родительский каталог, может ли процесс создать временный каталог, проверить файл и ограничить права на него.
- [`WriteError.write`](/foldy/ru/docs/troubleshooting/#WriteError.write) — Проверьте запись во временный файл, свободное место и квоту. Ошибка кодирования строки даёт отдельную ошибку `RecordError`.
- [`WriteError.publish`](/foldy/ru/docs/troubleshooting/#WriteError.publish) — Проверьте права на каталог и поддержку жёстких ссылок при создании либо переименования при замене. Занятое имя в режиме создания даёт `Frame.TargetExists`.
- [`WriteError.cleanup`](/foldy/ru/docs/troubleshooting/#WriteError.cleanup) — Сначала проверьте целевой файл. Он мог появиться до того, как процессу не удалось удалить временный каталог.

## См. также

- [Запись CSV и JSONL](/foldy/ru/docs/destinations.md)

[`FileError`](/foldy/ru/docs/reference/io/FileError.md) · [`FileWriter`](/foldy/ru/docs/reference/io/FileWriter.md) · [`RecordError`](/foldy/ru/docs/reference/io/RecordError.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/io/src/errors.ts#L32)
