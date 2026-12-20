# FileWriter.make

`@foldy/io` · value

Effect, который получает `FileSystem` и `Path` и создаёт стандартную реализацию записи. Вызывайте `yield* FileWriter.make` без скобок. Работа с файлами начинается при `publish`.

```ts
import { FileWriter } from "@foldy/io"
```

## TypeScript

```ts
Effect<FileWriterService, never, FileSystem | Path>
```

### Другие пути импорта

- `import { FileWriter } from "@foldy/io/files"` · `FileWriter.make`

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect, FileSystem, Layer, Path, Stream } from "effect"
import { FileWriter } from "@foldy/io"
import { NodeFiles } from "@foldy/io/node"

const demo = Effect.gen(function* () {
  const fs = yield* FileSystem.FileSystem
  const path = (yield* fs.makeTempDirectoryScoped()) + "/note"
  const base = yield* FileWriter.make
  let published = 0
  const writer = FileWriter.of({
    publish: (target, stage) => base.publish(target, stage).pipe(
      Effect.tap(() => Effect.sync(() => { published++ })),
    ),
  })
  const write = Stream.make("first").pipe(
    Stream.encodeText,
    Stream.run(FileWriter.sink({ path, mode: "create" })),
    Effect.provideService(FileWriter, writer),
  )
  yield* write
  const again = yield* Effect.flip(write)
  return { published, error: again._tag }
})
const services = Layer.merge(Path.layer, NodeFiles.layerFileSystem)
const run = demo.pipe(Effect.scoped, Effect.provide(services))
console.log(JSON.stringify(await Effect.runPromise(run)))
```

Результат

```json
{"published":1,"error":"TargetExists"}
```

## Поведение

Обёртка считает успешные вызовы `publish`. Два запуска одного Effect дают две попытки записи. В режиме создания вторая завершается с `TargetExists`, поэтому счётчик остаётся равным единице. Здесь мы используем `Effect.flip`, поскольку ожидаем ошибку при второй попытке.

## См. также

- [Запись CSV и JSONL](/foldy/ru/docs/destinations.md)

[`FileWriter.of`](/foldy/ru/docs/reference/io/FileWriter.of.md) · [`FileWriter.layer`](/foldy/ru/docs/reference/io/FileWriter.layer.md) · [`FileWriterService`](/foldy/ru/docs/reference/io/FileWriterService.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/io/src/file-writer.ts#L61)
