# ByteSource

`@foldy/io` · type

Именованный поток порций байтов Effect. Подходит для загрузок, тестов в памяти и транспорта, уже выдающего поток.

```ts
import type { ByteSource } from "@foldy/io"
```

## TypeScript

```ts
interface ByteSource<E = never, R = never> {
    readonly name: string;
    readonly bytes: Stream.Stream<Uint8Array, E, R>;
}
```

- [`ByteSource.name`](/foldy/ru/docs/reference/io/ByteSource/#member-name) — Непустое имя для диагностики. Можно указать URI. Сами байты передаёт вызывающая сторона.
- [`ByteSource.bytes`](/foldy/ru/docs/reference/io/ByteSource/#member-bytes) — Поток фрагментов. Граница может пройти внутри записи или символа UTF-8. Ошибки и требования потока сохраняются в типе фрейма.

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

Нужно непустое диагностическое имя. Допустим URI. Запись может быть разбита на порции, а порция — содержать несколько записей. Корректность UTF-8 требуется для полной последовательности байтов. Ошибки `E` и сервисы `R` потока сохраняются без добавления файловой системы.

## См. также

- [Чтение CSV](/foldy/ru/docs/csv.md)

[`Source.csv`](/foldy/ru/docs/reference/io/Source.csv.md) · [`Source.jsonl`](/foldy/ru/docs/reference/io/Source.jsonl.md) · [`ByteDestination`](/foldy/ru/docs/reference/io/ByteDestination.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/io/src/file.ts#L9)
