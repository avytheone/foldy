# Destination

`@foldy/io` · namespace

Кодирует поток строк в CSV или JSON Lines. Можно указать локальный путь или передать именованный приёмник байтов.

```ts
import { Destination } from "@foldy/io"
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect, Schema, Sink, Stream } from "effect"
import { Frame } from "@foldy/frame"
import { Destination, type ByteDestination, type CsvDestinationOptions } from "@foldy/io"

const data = Frame.fromRows([{ n: 2 }])
const target = {
  name: "response", sink: Sink.collect<Uint8Array>(),
} satisfies ByteDestination<readonly Uint8Array[]>
const write = Destination.csv(target, {
  schema: Schema.Struct({ n: Schema.NumberFromString }),
  columns: ["n"],
} satisfies CsvDestinationOptions<{ n: number }, { n: string }>)
const result = data.pipe(
  Frame.run(write),
  Effect.flatMap(chunks =>
    Stream.fromIterable(chunks).pipe(Stream.decodeText(), Stream.mkString)),
  Effect.provide(Frame.local),
)
console.log(JSON.stringify(await Effect.runPromise(result)))
```

Результат

```json
"n\n2\n"
```

## Поведение

Для пути нужен `FileWriter`, результат приёмника — `void`. Именованный `ByteDestination` сохраняет результат, ошибки и сервисы приёмника байтов. Режим файла для него недопустим. Кодированию нужны выходные сервисы схемы. Примените `Frame.run` с `Frame.local` или `Stream.run` к потоку.

## TypeScript

[`Destination.jsonl`](/foldy/ru/docs/reference/io/Destination.jsonl.md) · [`Destination.csv`](/foldy/ru/docs/reference/io/Destination.csv.md)

## См. также

- [Запись CSV и JSONL](/foldy/ru/docs/destinations.md)

[`Destination.csv`](/foldy/ru/docs/reference/io/Destination.csv.md) · [`Destination.jsonl`](/foldy/ru/docs/reference/io/Destination.jsonl.md) · [`Frame.run`](/foldy/ru/docs/reference/frame/Frame.run.md) · [`Frame.write`](/foldy/ru/docs/reference/frame/Frame.write.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/io/src/destination.ts#L127)
