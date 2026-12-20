# Source

`@foldy/io` · namespace

Строит ленивый фрейм из текста с разделителями или JSON Lines. Декодер задаётся на границе входа.

```ts
import { Source } from "@foldy/io"
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect, Schema, Stream } from "effect"
import { Frame } from "@foldy/frame"
import { Source, type ByteSource, type CsvOptions } from "@foldy/io"

const input: ByteSource = {
  name: "stock.csv",
  bytes: Stream.make("title,n\nA,2\n").pipe(Stream.encodeText),
}
const Row = Schema.Struct({ title: Schema.String, n: Schema.fromJsonString(Schema.Finite) })
const options: CsvOptions<typeof Row.Type> = { schema: Row }
const data = Source.csv(input, options)
const read = Frame.collect(data).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Результат

```json
[{"title":"A","n":2}]
```

## Поведение

Строка обозначает локальный путь. В Bun или Node.js предоставьте `NodeFiles.layerFileSystem`. Для `ByteSource` ресурсами потока управляет вызывающая сторона. Ошибки и сервисы потока сохраняются. В обоих случаях нужны сервисы декодера и исполнитель с поддержкой потоков, например `Frame.local`.

## TypeScript

[`Source.csv`](/foldy/ru/docs/reference/io/Source.csv.md) · [`Source.jsonl`](/foldy/ru/docs/reference/io/Source.jsonl.md)

## См. также

- [Чтение JSON Lines](/foldy/ru/docs/io.md)

[`Source.csv`](/foldy/ru/docs/reference/io/Source.csv.md) · [`Source.jsonl`](/foldy/ru/docs/reference/io/Source.jsonl.md) · [`ByteSource`](/foldy/ru/docs/reference/io/ByteSource.md) · [`Parquet.scan`](/foldy/ru/docs/reference/io/Parquet.scan.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/io/src/index.ts#L11)
