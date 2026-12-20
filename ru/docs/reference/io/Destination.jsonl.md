# Destination.jsonl

`@foldy/io` · function

Записывает по одному компактному объекту JSON с завершающим LF на строку входа. Пустой вход не создаёт записей.

```ts
import { Destination } from "@foldy/io"
```

```text
Destination.jsonl("out.jsonl", { schema })
Destination.jsonl({ name, sink }, { schema })
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect, Schema, Sink, Stream } from "effect"
import { Frame } from "@foldy/frame"
import { Destination, type ByteDestination, type JsonlDestinationOptions } from "@foldy/io"

const data = Frame.fromRows([{ n: 2 }])
const target = {
  name: "response", sink: Sink.collect<Uint8Array>(),
} satisfies ByteDestination<readonly Uint8Array[]>
const write = Destination.jsonl(target, {
  schema: Schema.Struct({ n: Schema.Number }),
} satisfies JsonlDestinationOptions<{ n: number }>)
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
"{\"n\":2}\n"
```

## Поведение

Схема должна кодировать объект, совместимый с JSON. На верхнем уровне недопустимы `null`, массив и скаляр. Задайте представление пропусков в схеме. Ошибка кодирования даёт `RecordError` с причиной `schema`. Если значение нельзя записать как объект, причина — `shape`.

Для пути нужен `FileWriter`, результат приёмника — `void`. Именованный `ByteDestination` сохраняет результат, ошибки и сервисы приёмника байтов. Режим файла для него недопустим. Кодированию нужны выходные сервисы схемы. Примените `Frame.run` с `Frame.local` или `Stream.run` к потоку.

Для пути по умолчанию действует `mode: "create"`. При совпадении имён возникнет `Frame.TargetExists`. Для намеренной замены используйте `"replace"`. Родительская папка должна существовать. При записи в собственный приёмник байтов частичной выдачей управляет транспорт.

## TypeScript

Перегрузка 1

```ts
<A extends object, R>(path: string, options: JsonlDestinationOptions<A, R>): FileSink<A, R>
```

Перегрузка 2

```ts
<A extends object, R, B, E, SR>(output: ByteDestination<B, E, SR>, options: ForBytes<JsonlDestinationOptions<A, R>>): EncodedSink<A, B, E, R | SR>
```

### Типы из сигнатуры

```ts
type FileSink<A, R> = EncodedSink<A, void, FileError, FileWriter | R>;
```

```ts
type EncodedSink<A, B, E, R> = Sink.Sink<B, A, never, E | Frame.InvalidPlan | RecordError, R>;
```

```ts
type ForBytes<Options> = Options & {
    readonly mode?: never;
};
```

## См. также

- [Запись CSV и JSONL](/foldy/ru/docs/destinations.md)

- [Сверить четыре источника](/foldy/ru/docs/examples/stats/source-parity.md)

[`JsonlDestinationOptions`](/foldy/ru/docs/reference/io/JsonlDestinationOptions.md) · [`Source.jsonl`](/foldy/ru/docs/reference/io/Source.jsonl.md) · [`Frame.run`](/foldy/ru/docs/reference/frame/Frame.run.md) · [`RecordError`](/foldy/ru/docs/reference/io/RecordError.md) · [`Frame`](/foldy/ru/docs/reference/frame/Frame.md) · [`FileError`](/foldy/ru/docs/reference/io/FileError.md) · [`FileWriter`](/foldy/ru/docs/reference/io/FileWriter.md) · [`ByteDestination`](/foldy/ru/docs/reference/io/ByteDestination.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/io/src/destination.ts#L80)
