# Передать результат без файла

Слово Relay разрезано между порциями байтов. В CSV оно попадает целиком, файловая система не нужна.

[Подготовка](/foldy/ru/docs/start.md). Запустите из корня репозитория.

```sh
bun packages/io/examples/bytes.ts
```

[io/examples/bytes.ts](https://github.com/avytheone/foldy/blob/main/packages/io/examples/bytes.ts)

```ts
import { Effect, Schema, Sink, Stream } from "effect"
import { Frame } from "@foldy/frame"
import { Destination, Source } from "@foldy/io"

// The network split one title across two chunks.
const bytes = Stream.make('{"title":"Orbit","copies":4}\n{"title":"Re', 'lay","copies":1}\n').pipe(Stream.encodeText)
const album = Schema.Struct({ title: Schema.String, copies: Schema.Finite })
const csv = Destination.csv({ name: "response", sink: Sink.collect<Uint8Array>() }, {
  schema: Schema.Struct({ title: Schema.String, copies: Schema.FiniteFromString }),
  columns: ["title", "copies"],
})
const report = Source.jsonl({ name: "stock", bytes }, { schema: album }).pipe(
  Frame.where($ => $.copies.lt(3)),
  Frame.run(csv),
  Effect.flatMap(chunks => Stream.fromIterable(chunks).pipe(Stream.decodeText(), Stream.mkString)),
)

// This tiny example collects the response in memory. A real sink can send it chunk by chunk.
console.log(await Effect.runPromise(report.pipe(Effect.provide(Frame.local))))
```

Кодировщик превращает строки в байты. Приёмник передаёт их по назначению. Для клиента, готового читать по частям, подойдёт поток. Если читатели должны увидеть только готовый отчёт, предусмотрите публикацию целого файла.

[Запись CSV и JSONL](/foldy/ru/docs/destinations.md)

## API в коде

[`Destination.csv`](/foldy/ru/docs/reference/io/Destination.csv.md) · [`Source.jsonl`](/foldy/ru/docs/reference/io/Source.jsonl.md) · [`Frame.where`](/foldy/ru/docs/reference/frame/Frame.where.md) · [`expr.lt`](/foldy/ru/docs/reference/frame/expr.lt.md) · [`Frame.run`](/foldy/ru/docs/reference/frame/Frame.run.md) · [`Frame.local`](/foldy/ru/docs/reference/frame/Frame.local.md)
