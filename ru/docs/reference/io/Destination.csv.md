# Destination.csv

`@foldy/io` · function

Создаёт приёмник Effect для заголовка и одной записи CSV в UTF-8 на строку входа. У пустой таблицы заголовок тоже записывается.

```ts
import { Destination } from "@foldy/io"
```

```text
Destination.csv("out.csv", { schema, columns })
Destination.csv({ name, sink }, { schema, columns })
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

В `columns` перечислите все имена закодированных полей ровно один раз в порядке выдачи. Пустой список запрещён. После кодирования каждая ячейка должна быть корректной строкой, включая представление пропуска. По умолчанию разделитель — запятая. Можно выбрать один печатный символ ASCII, кроме двойной кавычки, или табуляцию.

Внутри текста в кавычках кавычка удваивается. Каждая запись заканчивается LF. Пустой список, повторы столбцов и неверный разделитель дают `Frame.InvalidPlan`. В `RecordError.reason` значение `schema` указывает на ошибку кодирования, а `shape` может означать несовпадение `columns` с закодированными полями. Первая запись данных на выходе имеет номер два.

Для пути нужен `FileWriter`, результат приёмника — `void`. Именованный `ByteDestination` сохраняет результат, ошибки и сервисы приёмника байтов. Режим файла для него недопустим. Кодированию нужны выходные сервисы схемы. Примените `Frame.run` с `Frame.local` или `Stream.run` к потоку.

Для пути по умолчанию действует `mode: "create"`. При совпадении имён возникнет `Frame.TargetExists`. Для намеренной замены используйте `"replace"`. Родительская папка должна существовать. При записи в собственный приёмник байтов частичной выдачей управляет транспорт.

## TypeScript

Перегрузка 1

```ts
<A extends object, I extends object, R>(path: string, options: CsvDestinationOptions<A, I, R>): FileSink<A, R>
```

Перегрузка 2

```ts
<A extends object, I extends object, R, B, E, SR>(output: ByteDestination<B, E, SR>, options: ForBytes<CsvDestinationOptions<A, I, R>>): EncodedSink<A, B, E, R | SR>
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

- [Вывести заказ в CSV](/foldy/ru/docs/examples/io/convert.md)
- [Передать результат без файла](/foldy/ru/docs/examples/io/bytes.md)
- [Сверить четыре источника](/foldy/ru/docs/examples/stats/source-parity.md)

[`CsvDestinationOptions`](/foldy/ru/docs/reference/io/CsvDestinationOptions.md) · [`ByteDestination`](/foldy/ru/docs/reference/io/ByteDestination.md) · [`Source.csv`](/foldy/ru/docs/reference/io/Source.csv.md) · [`Frame.run`](/foldy/ru/docs/reference/frame/Frame.run.md) · [`FileWriter`](/foldy/ru/docs/reference/io/FileWriter.md) · [`Frame`](/foldy/ru/docs/reference/frame/Frame.md) · [`RecordError`](/foldy/ru/docs/reference/io/RecordError.md) · [`FileError`](/foldy/ru/docs/reference/io/FileError.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/io/src/destination.ts#L97)
