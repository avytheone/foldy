# Frame.run

`@foldy/frame` · function

Передаёт поток строк приёмнику Effect. Приёмник определяет результат успешного запуска и может остановить чтение раньше.

```ts
import { Frame } from "@foldy/frame"
```

```text
Frame.run(plan, sink)
plan.pipe(Frame.run(sink))
```

Результат `Effect.Effect<B, E | E2 | Frame.Failure, R | R2 | Frame.Executor>`

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

### Внутри pipe

```ts
import { Effect, Sink } from "effect"
import { Frame } from "@foldy/frame"

const data = Frame.fromRows([{ n: 1 }, { n: 2 }])
const result = data.pipe(
  Frame.run(Sink.take<Frame.Row<typeof data>>(1)),
  Effect.provide(Frame.local),
)
console.log(JSON.stringify(await Effect.runPromise(result)))
```

### Прямой вызов

```ts
import { Effect, Sink } from "effect"
import { Frame } from "@foldy/frame"

const data = Frame.fromRows([{ n: 1 }, { n: 2 }])
const result = Frame.run(data, Sink.take<Frame.Row<typeof data>>(1)).pipe(
  Effect.provide(Frame.local),
)
console.log(JSON.stringify(await Effect.runPromise(result)))
```

### Результат обоих вариантов

```json
[{"n":1}]
```

## Поведение

Приёмник читает строку `A` и выдаёт результат `B`. Остатки `L` наружу не возвращаются. На пустом входе ответ зависит от приёмника. Пропуски поступают к нему как есть. При записи по схеме они могут вызвать ошибку.

Предоставьте `Frame.local`, сервисы источника и `R2` приёмника. Оба канала ошибок сохранятся. Исполнитель Polars не выдаёт поток строк. Для него есть `Frame.write`.

## TypeScript

Перегрузка 1

```ts
<A extends object, B, L, E2, R2>(sink: Sink.Sink<B, A, L, E2, R2>): <E, R>(self: Frame<A, E, R>) => Result<B, E | E2, R | R2>
```

Перегрузка 2

```ts
<A extends object, E, R, B, L, E2, R2>(self: Frame<A, E, R>, sink: Sink.Sink<B, A, L, E2, R2>): Result<B, E | E2, R | R2>
```

### Типы из сигнатуры

```ts
type Result<A, E, R> = Effect.Effect<A, E | FrameError, R | Executor>;
```

### Другие пути импорта

- `import type { run } from "@foldy/frame/adapter"` · `typeof run`

## См. также

- [Запись CSV и JSONL](/foldy/ru/docs/destinations.md)

- [Можно ли загрузить каталог?](/foldy/ru/docs/examples/quality/catalog.md)
- [Вывести заказ в CSV](/foldy/ru/docs/examples/io/convert.md)
- [Передать результат без файла](/foldy/ru/docs/examples/io/bytes.md)

[`Frame.stream`](/foldy/ru/docs/reference/frame/Frame.stream.md) · [`Frame.write`](/foldy/ru/docs/reference/frame/Frame.write.md) · [`Destination.csv`](/foldy/ru/docs/reference/io/Destination.csv.md) · [`Destination.jsonl`](/foldy/ru/docs/reference/io/Destination.jsonl.md) · [`Frame`](/foldy/ru/docs/reference/frame/Frame.md) · [`Frame.Failure`](/foldy/ru/docs/reference/frame/Frame.Failure.md) · [`Frame.Executor`](/foldy/ru/docs/reference/frame/Frame.Executor.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/execution.ts#L61)
