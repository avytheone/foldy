# Source.csv

`@foldy/io` · function

Читает CSV в UTF-8 и декодирует каждую запись данных в типизированную строку. Нужна схема одной строки. Ячейки поступают в декодер как текст.

```ts
import { Source } from "@foldy/io"
```

```text
Source.csv("data.csv", { schema: Row })
Source.csv({ name, bytes }, { schema: Row, delimiter: ";" })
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

Заголовок обязателен. Единственное допустимое значение `header` — `true`, оно же принято по умолчанию. Имена непустые и уникальные. По умолчанию `delimiter` — запятая. Допустим один печатный символ ASCII, кроме двойной кавычки, или табуляция. Число полей должно совпадать с заголовком.

Если пустая ячейка и слово `null` обозначают один пропуск, преобразуйте пустую строку в текст JSON `null` через `Schema.Literal("").transform("null")`. Затем декодируйте строку через `Schema.fromJsonString(Schema.NullOr(Schema.Finite))`. В руководстве по CSV есть полный кодек для чтения и записи.

Внутри кавычек допустимы разделители и переводы строк. Удваивайте кавычку для экранирования. Пустая ячейка остаётся пустой строкой. В примере пустая ячейка даст ошибку. В текущей версии Effect декодер `Schema.FiniteFromString` превратил бы её в ноль. Пустой файл, одна метка BOM или один корректный заголовок дают ноль строк.

Параметр `maxRecordBytes` принимает положительное целое в безопасном диапазоне. По умолчанию на логическую запись, включая заголовок, отводится 1 МиБ. Кавычки и внутренние переводы строк учитываются. Начальная метка BOM и завершающий LF не учитываются. CR перед LF входит в размер.

Строка обозначает локальный путь. В Bun или Node.js предоставьте `NodeFiles.layerFileSystem`. Для `ByteSource` ресурсами потока управляет вызывающая сторона. Ошибки и сервисы потока сохраняются. В обоих случаях нужны сервисы декодера и исполнитель с поддержкой потоков, например `Frame.local`.

Параметры проверяются при открытии потока. Неверные параметры, путь и ошибки чтения файла дают `SourceError`. Повреждённая запись или отказ декодера дают `RecordError`. Обработка останавливается на ошибке. Успешный просмотр может оставить следующие записи непроверенными даже в той же порции байтов.

## TypeScript

```ts
<A extends object, R, I extends Input = string>(input: I, options: CsvOptions<A, R>): Frame<A, InputError<I> | SourceError | RecordError, R | InputServices<I>>
```

### Типы из сигнатуры

```ts
type Input = string | ByteSource<unknown, unknown>;
```

```ts
type InputError<I> = I extends ByteSource<infer E, unknown> ? E : never;
```

```ts
type InputServices<I> = I extends ByteSource<unknown, infer R> ? R : FileSystem.FileSystem;
```

## См. также

- [Чтение CSV](/foldy/ru/docs/csv.md)

- [Прочитать CSV поставщика](/foldy/ru/docs/examples/io/csv-report.md)
- [Вывести заказ в CSV](/foldy/ru/docs/examples/io/convert.md)
- [Сверить четыре источника](/foldy/ru/docs/examples/stats/source-parity.md)

[`CsvOptions`](/foldy/ru/docs/reference/io/CsvOptions.md) · [`ByteSource`](/foldy/ru/docs/reference/io/ByteSource.md) · [`Source.jsonl`](/foldy/ru/docs/reference/io/Source.jsonl.md) · [`RecordError`](/foldy/ru/docs/reference/io/RecordError.md) · [`Destination.csv`](/foldy/ru/docs/reference/io/Destination.csv.md) · [`NodeFiles.layerFileSystem`](/foldy/ru/docs/reference/io/node/NodeFiles.layerFileSystem.md) · [`Frame`](/foldy/ru/docs/reference/frame/Frame.md) · [`SourceError`](/foldy/ru/docs/reference/io/SourceError.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/io/src/csv.ts#L20)
