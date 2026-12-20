# Frame.materialize

`@foldy/frame` · function

Создаёт снимок за одно чтение в области Effect вызывающего кода. Все зависимые чтения должны завершиться до её закрытия.

```ts
import { Frame } from "@foldy/frame"
```

```text
Frame.materialize(plan)
plan.pipe(Frame.materialize)
```

Результат `Effect.Effect<Frame.Materialized<A>, E | Frame.Failure, R | Frame.Executor | Scope.Scope>`

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

### Прямой вызов

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const data = Frame.fromRows([{ x: 1 }])
const report = Effect.gen(function* () {
  const view = yield* Frame.materialize(data)
  return yield* Frame.collect(view)
})
const read = report.pipe(Effect.scoped, Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

### Внутри pipe

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const data = Frame.fromRows([{ x: 1 }])
const report = Effect.gen(function* () {
  const view = yield* data.pipe(Frame.materialize)
  return yield* Frame.collect(view)
})
const read = report.pipe(Effect.scoped, Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

### Результат обоих вариантов

```json
[{"x":1}]
```

## Поведение

Оберните в `Effect.scoped` и создание, и использование. Даже у пустого снимка есть срок жизни. Позднее чтение даёт `Frame.ExpiredMaterialization`. Если работа помещается в одну функцию, область предоставит `Frame.withMaterialized`.

Исполнитель `Frame.local` хранит весь результат в памяти, включая пропуски и точные значения. Объекты могут оставаться общими с источником. Polars отклоняет материализацию.

## TypeScript

```ts
<A extends object, E, R>(input: Frame<A, E, R>): Effect<Materialized<A>, FrameError | E, Executor | R | Scope>
```

### Другие пути импорта

- `import type { materialize } from "@foldy/frame/adapter"` · `typeof materialize`

## См. также

- [Потоки и снимки](/foldy/ru/docs/streams-and-snapshots.md)

- [Разрешить статистику и запретить выгрузку](/foldy/ru/docs/examples/frame/executor-errors.md)

[`Frame.withMaterialized`](/foldy/ru/docs/reference/frame/Frame.withMaterialized.md) · [`Frame.Materialized`](/foldy/ru/docs/reference/frame/Frame.Materialized.md) · [`Frame.ExpiredMaterialization`](/foldy/ru/docs/reference/frame/Frame.ExpiredMaterialization.md) · [`Frame`](/foldy/ru/docs/reference/frame/Frame.md) · [`Frame.Failure`](/foldy/ru/docs/reference/frame/Frame.Failure.md) · [`Frame.Executor`](/foldy/ru/docs/reference/frame/Frame.Executor.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/execution.ts#L77)
