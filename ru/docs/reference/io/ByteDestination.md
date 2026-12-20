# ByteDestination

`@foldy/io` · type

Непустое диагностическое имя и приёмник порций байтов UTF-8. Параметр `B` задаёт результат приёмника, `E` — ошибки, `R` — сервисы.

```ts
import type { ByteDestination } from "@foldy/io"
```

## TypeScript

```ts
interface ByteDestination<B, E = never, R = never> {
    readonly name: string;
    readonly sink: Sink.Sink<B, Uint8Array, never, E, R>;
}
```

- [`ByteDestination.name`](/foldy/ru/docs/reference/io/ByteDestination/#member-name) — Непустое имя приёмника для диагностики кодирования. Для байтового приёмника режим записи в файл не указывается.
- [`ByteDestination.sink`](/foldy/ru/docs/reference/io/ByteDestination/#member-sink) — Приёмник фрагментов закодированных данных. `Frame.run` возвращает его результат и сохраняет ошибки и требования к сервисам.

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

В одной порции байтов может быть много записей. Декодируйте ответ потоком через `Stream.decodeText()`. При неограниченной выгрузке избегайте накопления всех байтов в памяти. Этот контракт не предусматривает публикацию файла и откат.

## См. также

- [Запись CSV и JSONL](/foldy/ru/docs/destinations.md)

[`ByteSource`](/foldy/ru/docs/reference/io/ByteSource.md) · [`Destination.csv`](/foldy/ru/docs/reference/io/Destination.csv.md) · [`Destination.jsonl`](/foldy/ru/docs/reference/io/Destination.jsonl.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/io/src/destination.ts#L23)
