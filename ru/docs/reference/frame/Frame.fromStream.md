# Frame.fromStream

`@foldy/frame` · function

Строит локальный фрейм на потоке объектов. Подписка происходит при выполнении запроса.

```ts
import { Frame } from "@foldy/frame"
```

```text
Frame.fromStream(stream)
Frame.fromStream(unknownRows, { schema: Row })
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect, Stream } from "effect"
import { Frame } from "@foldy/frame"

const plan = Frame.fromStream(Stream.make({ n: 2 }, { n: 5 }, { n: 8 }))
const read = Frame.stream(plan).pipe(
  Stream.take(2),
  Stream.map(row => row.n),
  Stream.runCollect,
  Effect.provide(Frame.local),
)
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Результат

```json
[2,5]
```

## Поведение

Схема декодирует отдельные элементы и добавляет `SchemaError` и свои сервисы к ошибкам и требованиям потока. Без схемы типизированные строки и пропуски передаются как есть. Пустой поток не даёт строк. При досрочном завершении поздняя запись может остаться непроверенной.

Используйте `Frame.local`. Источник может отдавать элементы порциями. Даже небольшой запрос начала результата способен прочитать больше элементов. Сортировки, окна и некоторые соединения могут накапливать вход.

## TypeScript

Перегрузка 1

```ts
<A extends object, E, R>(stream: Stream.Stream<A, E, R>): Frame<A, E, R>
```

Перегрузка 2

```ts
<A extends object, E, R, SR>(stream: Stream.Stream<unknown, E, R>, options: { readonly schema: Schema.ConstraintDecoder<A, SR>; }): Frame<A, E | Schema.SchemaError, R | SR>
```

### Другие пути импорта

- `import type { fromStream } from "@foldy/frame/adapter"` · `typeof fromStream`

## См. также

- [Обработать большой вход по частям](/foldy/ru/docs/large-inputs.md)

- [Ошибка в третьем чеке](/foldy/ru/docs/examples/frame/stream.md)

[`Frame.stream`](/foldy/ru/docs/reference/frame/Frame.stream.md) · [`Frame.run`](/foldy/ru/docs/reference/frame/Frame.run.md) · [`Frame.fromEffect`](/foldy/ru/docs/reference/frame/Frame.fromEffect.md) · [`Source.csv`](/foldy/ru/docs/reference/io/Source.csv.md) · [`Frame`](/foldy/ru/docs/reference/frame/Frame.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/source.ts#L48)
