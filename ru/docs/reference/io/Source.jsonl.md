# Source.jsonl

`@foldy/io` · function

Читает по одному объекту JSON в UTF-8 на строку. Передайте декодер отдельного объекта. При каждом выполнении источник открывается заново.

```ts
import { Source } from "@foldy/io"
```

```text
Source.jsonl("events.jsonl", { schema: Event })
Source.jsonl({ name, bytes }, { schema: Event })
```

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

Используйте LF или CRLF. Завершающий перевод строки необязателен. Пустой вход даёт ноль строк. Пустая строка, комментарий или начальная BOM приводят к ошибке разбора. Массив, скаляр и `null` на верхнем уровне не проходят проверку формы. Свойство может быть `null`, если это разрешено схемой.

Единственное правило `missingField` — `"reject"`, оно действует по умолчанию. Необязательные свойства определяет декодер. Автоматической подстановки `null` вместо отсутствующего поля нет. Положительное безопасное целое `maxRecordBytes` ограничивает строку по умолчанию одним МиБ с учётом CR и без LF.

Строка обозначает локальный путь. В Bun или Node.js предоставьте `NodeFiles.layerFileSystem`. Для `ByteSource` ресурсами потока управляет вызывающая сторона. Ошибки и сервисы потока сохраняются. В обоих случаях нужны сервисы декодера и исполнитель с поддержкой потоков, например `Frame.local`.

Параметры проверяются при открытии потока. Неверные параметры, путь и ошибки чтения файла дают `SourceError`. Повреждённая запись или отказ декодера дают `RecordError`. Обработка останавливается на ошибке. Успешный просмотр может оставить следующие записи непроверенными даже в той же порции байтов.

## TypeScript

```ts
<A extends object, R, I extends Input = string>(input: I, options: JsonlOptions<A, R>): Frame<A, InputError<I> | SourceError | RecordError, R | InputServices<I>>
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

- [Чтение JSON Lines](/foldy/ru/docs/io.md)

- [Найти ошибочную строку](/foldy/ru/docs/examples/io/jsonl-report.md)
- [Вывести заказ в CSV](/foldy/ru/docs/examples/io/convert.md)
- [Передать результат без файла](/foldy/ru/docs/examples/io/bytes.md)

[`JsonlOptions`](/foldy/ru/docs/reference/io/JsonlOptions.md) · [`Source.csv`](/foldy/ru/docs/reference/io/Source.csv.md) · [`ByteSource`](/foldy/ru/docs/reference/io/ByteSource.md) · [`RecordError`](/foldy/ru/docs/reference/io/RecordError.md) · [`Destination.jsonl`](/foldy/ru/docs/reference/io/Destination.jsonl.md) · [`Frame`](/foldy/ru/docs/reference/frame/Frame.md) · [`SourceError`](/foldy/ru/docs/reference/io/SourceError.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/io/src/jsonl.ts#L16)
