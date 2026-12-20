# JsonlOptions

`@foldy/io` · type

Декодер строки, правило для отсутствующих полей и предел байтов в JSON Lines.

```ts
import type { JsonlOptions } from "@foldy/io"
```

## TypeScript

```ts
interface JsonlOptions<A extends object, R = never> {
    readonly schema: Schema.ConstraintDecoder<A, R>;
    readonly missingField?: "reject";
    readonly maxRecordBytes?: number;
}
```

- [`JsonlOptions.schema`](/foldy/ru/docs/reference/io/JsonlOptions/#member-schema) — Декодирует объект JSON после разбора каждой строки.
- [`JsonlOptions.missingField`](/foldy/ru/docs/reference/io/JsonlOptions/#member-missingField) — Единственная поддерживаемая политика. Необязательные свойства укажите в схеме. Автоматического заполнения отсутствующих ключей значением null нет. По умолчанию `"reject"`.
- [`JsonlOptions.maxRecordBytes`](/foldy/ru/docs/reference/io/JsonlOptions/#member-maxRecordBytes) — Положительное безопасное целое. Лимит относится к одной записи в байтах. Превышение даёт `RecordError.size`. По умолчанию `1048576`.

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect, Schema, Stream } from "effect"
import { Frame } from "@foldy/frame"
import { Source, type JsonlOptions } from "@foldy/io"

const bytes = Stream.make('{"n":1}\n{"n":2}').pipe(Stream.encodeText)
const options: JsonlOptions<{ n: number }> = {
  schema: Schema.Struct({ n: Schema.Number }),
  missingField: "reject",
}
const data = Source.jsonl({ name: "events", bytes }, options)
const read = Frame.collect(data).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Результат

```json
[{"n":1},{"n":2}]
```

## Поведение

Единственное правило `missingField` — `"reject"`, оно действует по умолчанию. Необязательные свойства определяет декодер. Автоматической подстановки `null` вместо отсутствующего поля нет. Положительное безопасное целое `maxRecordBytes` ограничивает строку по умолчанию одним МиБ с учётом CR и без LF.

## См. также

- [Чтение JSON Lines](/foldy/ru/docs/io.md)

[`Source.jsonl`](/foldy/ru/docs/reference/io/Source.jsonl.md) · [`RecordError`](/foldy/ru/docs/reference/io/RecordError.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/io/src/jsonl.ts#L7)
