# SourceError

`@foldy/io` · class

Ошибка параметров или доступа к файлу. Проверьте `operation`, `file` и исходную причину `cause`.

```ts
import { SourceError } from "@foldy/io"
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect, Schema, Stream } from "effect"
import { Frame } from "@foldy/frame"
import { Source, type SourceError } from "@foldy/io"

const data = Source.jsonl({ name: "rows", bytes: Stream.empty }, {
  schema: Schema.Struct({ n: Schema.Number }), maxRecordBytes: 0,
})
const read = Frame.collect(data).pipe(
  Effect.catchTag("SourceError", (e: SourceError) => Effect.succeed(e.operation)),
  Effect.provide(Frame.local),
)
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Результат

```json
"options"
```

## Поведение

При `options` проверьте путь, разделитель и лимит байтов. При `open` и `read` — доступ к файлу. Тип также допускает `close`. Сбой финализатора файла может выйти за пределы типизированного канала. У собственного потока байтов остаются свои ошибки.

## TypeScript

```ts
new (args: { readonly file: string; readonly operation: "options" | "open" | "read" | "close"; readonly cause: unknown; }): SourceError
```

```ts
message: string
cause: unknown
_tag: "SourceError"
file: string
operation: "read" | "options" | "open" | "close"
```

- [`SourceError._tag`](/foldy/ru/docs/reference/io/SourceError/#member-_tag) — По этому полю `Effect.catchTag` выбирает обработчик. Используйте литерал из типа.
- [`SourceError.message`](/foldy/ru/docs/reference/io/SourceError/#member-message) — Текст для диагностики. В программе выбирайте обработчик по тегу и структурированным полям.
- [`SourceError.cause`](/foldy/ru/docs/reference/io/SourceError/#member-cause) — Исходная ошибка. Перед разбором уточните тип значения. В нём могут быть входные данные или локальные пути.
- [`SourceError.file`](/foldy/ru/docs/reference/io/SourceError/#member-file) — Путь ввода или имя потока. При неверных параметрах источника имя может оказаться пустым.
- [`SourceError.operation`](/foldy/ru/docs/reference/io/SourceError/#member-operation) — Встроенный источник сообщает `options`, `open` или `read`. В типе есть также `close`, но сбой финализатора потока относится к дефектам Effect.

## Диагностика

- [`SourceError.options`](/foldy/ru/docs/troubleshooting/#SourceError.options) — До исправления записей проверьте локальный путь или имя потока, настройки разбора и положительный лимит байтов.
- [`SourceError.open`](/foldy/ru/docs/troubleshooting/#SourceError.open) — Проверьте путь относительно рабочего каталога процесса и право на чтение файла.
- [`SourceError.read`](/foldy/ru/docs/troubleshooting/#SourceError.read) — Посмотрите исходную ошибку файла. Чтение могло прерваться после корректных строк. У потока байтов приложения сохраняются собственные ошибки.
- [`SourceError.close`](/foldy/ru/docs/troubleshooting/#SourceError.close) — Операция есть в типе. При чтении по пути текущий адаптер преобразует ошибки потока в `open` или `read`. При сбое финализатора изучите причину завершения Effect.

## См. также

- [Чтение JSON Lines](/foldy/ru/docs/io.md)

[`RecordError`](/foldy/ru/docs/reference/io/RecordError.md) · [`Source.csv`](/foldy/ru/docs/reference/io/Source.csv.md) · [`Source.jsonl`](/foldy/ru/docs/reference/io/Source.jsonl.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/io/src/errors.ts#L11)
