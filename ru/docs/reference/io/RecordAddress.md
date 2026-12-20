# RecordAddress

`@foldy/io` · type

Имя источника или приёмника и номер логической записи с единицы. В CSV запись номер один — заголовок. Необязательное поле `line` указывает начальную физическую строку при чтении CSV.

```ts
import type { RecordAddress } from "@foldy/io"
```

## TypeScript

```ts
interface RecordAddress {
    readonly file: string;
    readonly record: number;
    readonly line?: number;
}
```

- [`RecordAddress.file`](/foldy/ru/docs/reference/io/RecordAddress/#member-file) — Путь или имя байтового потока, заданное приложением.
- [`RecordAddress.record`](/foldy/ru/docs/reference/io/RecordAddress/#member-record) — Номер логической записи с единицы. В CSV запись номер 1 — заголовок. В JSON Lines это номер строки.
- [`RecordAddress.line`](/foldy/ru/docs/reference/io/RecordAddress/#member-line) — Номер первой физической строки входной CSV-записи с единицы. Из-за переводов строк в кавычках он может отличаться от `record`.

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect, Schema, Stream } from "effect"
import { Frame } from "@foldy/frame"
import { Source, type RecordError, type RecordAddress } from "@foldy/io"

const bytes = Stream.make("n\nbad\n").pipe(Stream.encodeText)
const data = Source.csv({ name: "rows.csv", bytes }, {
  schema: Schema.Struct({ n: Schema.fromJsonString(Schema.Finite) }),
})
const read = Frame.collect(data).pipe(
  Effect.catchTag("RecordError", (error: RecordError) => {
    const at: RecordAddress = error.address
    return Effect.succeed({ reason: error.reason, record: at.record, line: at.line })
  }),
  Effect.provide(Frame.local),
)
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Результат

```json
{"reason":"schema","record":2,"line":2}
```

## Поведение

Перевод строки в кавычках может развести номера `record` и `line`. Для JSON Lines и записи на выходе `line` может отсутствовать. Тогда ориентируйтесь на номер записи.

## См. также

- [Чтение CSV](/foldy/ru/docs/csv.md)

[`RecordError`](/foldy/ru/docs/reference/io/RecordError.md) · [`Source.csv`](/foldy/ru/docs/reference/io/Source.csv.md) · [`Destination.csv`](/foldy/ru/docs/reference/io/Destination.csv.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/io/src/errors.ts#L4)
