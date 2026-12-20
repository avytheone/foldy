# CsvOptions

`@foldy/io` · type

Параметры одного источника CSV. Обязательный декодер строки задаёт тип результата `A` и контекст `R`.

```ts
import type { CsvOptions } from "@foldy/io"
```

## TypeScript

```ts
interface CsvOptions<A extends object, R = never> {
    readonly schema: Schema.ConstraintDecoder<A, R>;
    readonly header?: true;
    readonly delimiter?: string;
    readonly maxRecordBytes?: number;
}
```

- [`CsvOptions.schema`](/foldy/ru/docs/reference/io/CsvOptions/#member-schema) — Декодирует именованные текстовые ячейки. Задайте правило для пустой строки.
- [`CsvOptions.header`](/foldy/ru/docs/reference/io/CsvOptions/#member-header) — Первая логическая запись должна содержать уникальные непустые имена. Поддерживается только true. По умолчанию `true`.
- [`CsvOptions.delimiter`](/foldy/ru/docs/reference/io/CsvOptions/#member-delimiter) — Один печатный символ ASCII, кроме двойной кавычки, или табуляция. По умолчанию `","`.
- [`CsvOptions.maxRecordBytes`](/foldy/ru/docs/reference/io/CsvOptions/#member-maxRecordBytes) — Положительное безопасное целое. Лимит относится к одной записи в байтах. Превышение даёт `RecordError.size`. По умолчанию `1048576`.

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

Параметр `maxRecordBytes` принимает положительное целое в безопасном диапазоне. По умолчанию на логическую запись, включая заголовок, отводится 1 МиБ. Кавычки и внутренние переводы строк учитываются. Начальная метка BOM и завершающий LF не учитываются. CR перед LF входит в размер.

## См. также

- [Чтение CSV](/foldy/ru/docs/csv.md)

[`Source.csv`](/foldy/ru/docs/reference/io/Source.csv.md) · [`CsvDestinationOptions`](/foldy/ru/docs/reference/io/CsvDestinationOptions.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/io/src/csv.ts#L8)
