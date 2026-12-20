# NodeFiles.layerFileSystem

`@foldy/io/node` · value

Предоставляет `FileSystem` для чтения по пути. Объедините слой с `Frame.local` для CSV и JSON Lines. Для записи через `FileWriter` потребуется ещё один сервис.

```ts
import { NodeFiles } from "@foldy/io/node"
```

## TypeScript

```ts
Layer.Layer<FileSystem, never, never>
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect, FileSystem, Layer, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Source } from "@foldy/io"
import { NodeFiles } from "@foldy/io/node"

const demo = Effect.gen(function* () {
  const fs = yield* FileSystem.FileSystem
  const path = (yield* fs.makeTempDirectoryScoped()) + "/input.csv"
  yield* fs.writeFileString(path, "n\n2\n")
  const schema = Schema.Struct({ n: Schema.NumberFromString })
  return yield* Frame.collect(Source.csv(path, { schema }))
})
const live = Layer.merge(Frame.local, NodeFiles.layerFileSystem)
const result = await Effect.runPromise(demo.pipe(
  Effect.scoped, Effect.provide(live),
))
console.log(JSON.stringify(result))
```

Результат

```json
[{"n":2}]
```

## См. также

- [Чтение CSV](/foldy/ru/docs/csv.md)

- [Найти ошибочную строку](/foldy/ru/docs/examples/io/jsonl-report.md)
- [Прочитать CSV поставщика](/foldy/ru/docs/examples/io/csv-report.md)
- [Перенести отчёт на Parquet](/foldy/ru/docs/examples/polars/parquet-report.md)

[`NodeFiles.layer`](/foldy/ru/docs/reference/io/node/NodeFiles.layer.md) · [`Source.csv`](/foldy/ru/docs/reference/io/Source.csv.md) · [`Source.jsonl`](/foldy/ru/docs/reference/io/Source.jsonl.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/io/src/node.ts#L11)
