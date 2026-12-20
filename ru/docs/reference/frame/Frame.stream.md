# Frame.stream

`@foldy/frame` · function

Возвращает результат в виде потока Effect. Подписка открывает ресурсы и запускает чтение.

```ts
import { Frame } from "@foldy/frame"
```

```text
Frame.stream(plan)
plan.pipe(Frame.stream)
```

Результат `Stream.Stream<A, E | Frame.Failure, R | Frame.Executor>`

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

### Прямой вызов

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

### Внутри pipe

```ts
import { Effect, Stream } from "effect"
import { Frame } from "@foldy/frame"

const plan = Frame.fromStream(Stream.make({ n: 2 }, { n: 5 }, { n: 8 }))
const read = plan.pipe(
  Frame.stream,
  Stream.take(2),
  Stream.map(row => row.n),
  Stream.runCollect,
  Effect.provide(Frame.local),
)
console.log(JSON.stringify(await Effect.runPromise(read)))
```

### Результат обоих вариантов

```json
[2,5]
```

## Одно чтение на подписку

Поток выдаёт строки типа `A` в порядке результата и сохраняет поля с `null` и `undefined`. При пустом результате поток завершается без элементов. При запуске предоставьте исполнитель и сервисы `R` источника. Каждая подписка может заново открыть источник, поэтому результат второго чтения может отличаться.

Часть строк может дойти до потребителя перед ошибкой источника `E` или `Frame.Failure`. Если частичная запись недопустима, пишите во временное хранилище и подтверждайте результат после успешного завершения. Для потребителя Sink есть `Frame.run`.

## Ограничения и ошибки

Локальный фильтр над `Frame.fromStream` может выдавать строки постепенно. Сортировке и окну всё равно нужен вход в памяти. `Stream.take` ограничивает потребление, но декодирование может идти порциями. В Polars нет потоковой выдачи строк, операция завершается с `Frame.UnsupportedOperation`.

## TypeScript

```ts
<A extends object, E, R>(input: Frame<A, E, R>): Stream.Stream<A, E | FrameError, R | Executor>
```

### Другие пути импорта

- `import type { stream } from "@foldy/frame/adapter"` · `typeof stream`

## См. также

- [Обработать большой вход по частям](/foldy/ru/docs/large-inputs.md)

- [Ошибка в третьем чеке](/foldy/ru/docs/examples/frame/stream.md)

[`Frame.run`](/foldy/ru/docs/reference/frame/Frame.run.md) · [`Frame.fromStream`](/foldy/ru/docs/reference/frame/Frame.fromStream.md) · [`Frame.collect`](/foldy/ru/docs/reference/frame/Frame.collect.md) · [`Frame.preview`](/foldy/ru/docs/reference/frame/Frame.preview.md) · [`Frame.local`](/foldy/ru/docs/reference/frame/Frame.local.md) · [`Frame`](/foldy/ru/docs/reference/frame/Frame.md) · [`Frame.Failure`](/foldy/ru/docs/reference/frame/Frame.Failure.md) · [`Frame.Executor`](/foldy/ru/docs/reference/frame/Frame.Executor.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/execution.ts#L54)
