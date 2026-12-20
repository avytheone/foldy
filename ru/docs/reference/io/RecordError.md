# RecordError

`@foldy/io` · class

Ошибка отдельной входной или выходной записи. Сначала проверьте `address` и `reason`. Исходная причина `cause` может содержать данные записи.

```ts
import { RecordError } from "@foldy/io"
```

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

Причина `encoding` означает неверный UTF-8, `syntax` — ошибку разбора текста. Причина `shape` встречается при неверной ширине CSV или значении JSON вместо объекта. При `schema` проверьте декодирование или кодирование, при `size` — предел байтов. После ошибки продолжить с соседней записи нельзя.

## TypeScript

```ts
new (args: { readonly address: RecordAddress; readonly reason: "encoding" | "syntax" | "shape" | "schema" | "size"; readonly cause: unknown; }): RecordError
```

```ts
message: string
cause: unknown
_tag: "RecordError"
address: RecordAddress
reason: "schema" | "encoding" | "syntax" | "shape" | "size"
```

- [`RecordError._tag`](/foldy/ru/docs/reference/io/RecordError/#member-_tag) — По этому полю `Effect.catchTag` выбирает обработчик. Используйте литерал из типа.
- [`RecordError.message`](/foldy/ru/docs/reference/io/RecordError/#member-message) — Текст для диагностики. В программе выбирайте обработчик по тегу и структурированным полям.
- [`RecordError.cause`](/foldy/ru/docs/reference/io/RecordError/#member-cause) — Исходная ошибка. Перед разбором уточните тип значения. В нём могут быть входные данные или локальные пути.
- [`RecordError.address`](/foldy/ru/docs/reference/io/RecordError/#member-address) — Место во входных или выходных данных. Используйте `RecordAddress.record` даже при отсутствии номера физической строки.
- [`RecordError.reason`](/foldy/ru/docs/reference/io/RecordError/#member-reason) — Различает ошибку кодировки, синтаксиса, формы записи, схемы и превышение лимита байтов. При `RecordError.schema` проверьте кодек и исходную причину.

## Диагностика

- [`RecordError.encoding`](/foldy/ru/docs/troubleshooting/#RecordError.encoding) — В записи некорректный UTF-8. Уточните исходную кодировку и преобразуйте байты перед разбором. Номер записи есть в `address`.
- [`RecordError.syntax`](/foldy/ru/docs/troubleshooting/#RecordError.syntax) — Проверьте кавычки в многострочной ячейке CSV или синтаксис JSON в указанной строке. См. [пример неверной записи](/foldy/ru/docs/csv/#найдите-ошибочную-запись).
- [`RecordError.shape`](/foldy/ru/docs/troubleshooting/#RecordError.shape) — В CSV сравните число полей и имена после кодирования с заголовком. В JSONL каждая запись должна быть объектом.
- [`RecordError.schema`](/foldy/ru/docs/troubleshooting/#RecordError.schema) — Посмотрите `address` и причину в `cause`. На входе сопоставьте исходные ячейки с [декодером CSV](/foldy/ru/docs/csv/#преобразуйте-ячейки-через-schema). На выходе сравните [кодировщик](/foldy/ru/docs/destinations/#задайте-формат) с фактической строкой, включая пропуски.
- [`RecordError.size`](/foldy/ru/docs/troubleshooting/#RecordError.size) — Сравните размер одной записи с `maxRecordBytes`. Из-за пропущенной кавычки несколько строк CSV могут попасть в одну запись.

## См. также

- [Чтение CSV](/foldy/ru/docs/csv.md)

[`RecordAddress`](/foldy/ru/docs/reference/io/RecordAddress.md) · [`SourceError`](/foldy/ru/docs/reference/io/SourceError.md) · [`WriteError`](/foldy/ru/docs/reference/io/WriteError.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/io/src/errors.ts#L22)
