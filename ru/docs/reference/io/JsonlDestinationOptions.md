# JsonlDestinationOptions

`@foldy/io` · type

Обязательный кодек вывода и необязательный режим записи файла JSON Lines.

```ts
import type { JsonlDestinationOptions } from "@foldy/io"
```

## TypeScript

```ts
interface JsonlDestinationOptions<A extends object, R = never> {
    readonly schema: Schema.ConstraintCodec<A, object, unknown, R>;
    readonly mode?: FileTarget["mode"];
}
```

- [`JsonlDestinationOptions.schema`](/foldy/ru/docs/reference/io/JsonlDestinationOptions/#member-schema) — Кодирует строку как объект, совместимый с JSON. Преобразуйте bigint явно.
- [`JsonlDestinationOptions.mode`](/foldy/ru/docs/reference/io/JsonlDestinationOptions/#member-mode) — Режим создания защищает уже существующий файл. Для перезаписи укажите `replace` явно. Для приёмника байтов опустите настройку. По умолчанию `"create"`.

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

Для пути по умолчанию действует `mode: "create"`. При совпадении имён возникнет `Frame.TargetExists`. Для намеренной замены используйте `"replace"`. Родительская папка должна существовать. При записи в собственный приёмник байтов частичной выдачей управляет транспорт.

## См. также

- [Запись CSV и JSONL](/foldy/ru/docs/destinations.md)

[`Destination.jsonl`](/foldy/ru/docs/reference/io/Destination.jsonl.md) · [`JsonlOptions`](/foldy/ru/docs/reference/io/JsonlOptions.md) · [`FileTarget`](/foldy/ru/docs/reference/io/FileTarget.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/io/src/destination.ts#L7)
