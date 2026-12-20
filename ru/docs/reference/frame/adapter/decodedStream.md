# decodedStream

`@foldy/frame/adapter` · function

Подключает доверенный поток декодированных строк. Необязательное дерево схемы сообщает только сведения о столбцах.

```ts
import { decodedStream } from "@foldy/frame/adapter"
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect, Schema, Stream } from "effect"
import { Frame } from "@foldy/frame"
import { decodedStream } from "@foldy/frame/adapter"

const Row = Schema.Struct({ n: Schema.Number })
const plan = decodedStream(Stream.make({ n: 1 }), Row.ast)
const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Результат

```json
[{"n":1}]
```

## Поведение

Тип, ошибки, сервисы, пропуски и пустой результат передаются без изменений. Метаданные могут описать даже пустой вход. Передача AST не выявляет неверные строки. Декодируйте на границе или используйте `Frame.fromStream` со схемой.

## TypeScript

```ts
<A extends object, E, R>(rows: Stream.Stream<A, E, R>, schema?: SchemaAST.AST): Frame<A, E, R>
```

## См. также

- [Свой адаптер](/foldy/ru/docs/adapters.md)

[`Frame.fromStream`](/foldy/ru/docs/reference/frame/Frame.fromStream.md) · [`Source.csv`](/foldy/ru/docs/reference/io/Source.csv.md) · [`Frame`](/foldy/ru/docs/reference/frame/Frame.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/source.ts#L63)
