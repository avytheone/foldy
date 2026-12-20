# CsvDestinationOptions

`@foldy/io` · type

Кодек из строки `A` в объект для записи `I`, порядок столбцов и необязательные параметры формата и режима файла.

```ts
import type { CsvDestinationOptions } from "@foldy/io"
```

## TypeScript

```ts
interface CsvDestinationOptions<A extends object, I extends object, R = never> {
    readonly schema: Schema.ConstraintCodec<A, I, unknown, R>;
    readonly columns: readonly [
        StringKey<NoInfer<I>>,
        ...ReadonlyArray<StringKey<NoInfer<I>>>
    ];
    readonly delimiter?: string;
    readonly mode?: FileTarget["mode"];
}
```

- [`CsvDestinationOptions.schema`](/foldy/ru/docs/reference/io/CsvDestinationOptions/#member-schema) — Превращает каждую ячейку в корректную строку текста.
- [`CsvDestinationOptions.columns`](/foldy/ru/docs/reference/io/CsvDestinationOptions/#member-columns) — Перечислите все имена после кодирования ровно по одному разу, в порядке вывода. При пустом результате список задаёт заголовок.
- [`CsvDestinationOptions.delimiter`](/foldy/ru/docs/reference/io/CsvDestinationOptions/#member-delimiter) — Один печатный символ ASCII, кроме двойной кавычки, или табуляция. По умолчанию `","`.
- [`CsvDestinationOptions.mode`](/foldy/ru/docs/reference/io/CsvDestinationOptions/#member-mode) — Режим создания защищает уже существующий файл. Для перезаписи укажите `replace` явно. Для приёмника байтов опустите настройку. По умолчанию `"create"`.

### Типы из сигнатуры

```ts
type StringKey<I> = Extract<{
    [K in keyof I]-?: I[K] extends string ? K : never;
}[keyof I], string>;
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

Для пути по умолчанию действует `mode: "create"`. При совпадении имён возникнет `Frame.TargetExists`. Для намеренной замены используйте `"replace"`. Родительская папка должна существовать. При записи в собственный приёмник байтов частичной выдачей управляет транспорт.

## См. также

- [Запись CSV и JSONL](/foldy/ru/docs/destinations.md)

[`Destination.csv`](/foldy/ru/docs/reference/io/Destination.csv.md) · [`CsvOptions`](/foldy/ru/docs/reference/io/CsvOptions.md) · [`FileTarget`](/foldy/ru/docs/reference/io/FileTarget.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/io/src/destination.ts#L14)
