# Frame.Executor

`@foldy/frame` · class

Ключ сервиса Effect для проверки и выполнения фрейма. Предоставьте слой на границе приложения.

```ts
import { Frame } from "@foldy/frame"
```

```text
Effect.provide(Frame.local)
Frame.Executor.useSync(base => Frame.Executor.of({ ...base }))
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect, Layer } from "effect"
import { Frame } from "@foldy/frame"

let reads = 0
const measured = Layer.effect(Frame.Executor,
  Frame.Executor.useSync((base: Frame.ExecutorService) => Frame.Executor.of({
    ...base,
    execute: (plan, output) =>
      base.execute(plan, output).pipe(Effect.tap(() =>
        Effect.sync(() => { reads++ }))),
  })),
).pipe(Layer.provide(Frame.local))

const read = Frame.collect(Frame.fromRows([{ x: 1 }]))
await Effect.runPromise(read.pipe(Effect.provide(measured)))
console.log(JSON.stringify({ reads }))
```

Результат

```json
{"reads":1}
```

## Поведение

Построение запроса и `Frame.explain` не требуют слоя. Слои `Frame.local` и `Polars.layerReadOnly` предоставляют один ключ с разными возможностями. Внутри `Effect.gen` текущий сервис доступен через `yield* Frame.Executor`.

## TypeScript

Ключ сервиса Effect. Используйте `yield* Frame.Executor` в `Effect.gen`.

### Другие пути импорта

- `import type { Executor } from "@foldy/frame/adapter"` · `Executor`

## См. также

- [Свой адаптер](/foldy/ru/docs/adapters.md)

- [Посчитать выданные строки](/foldy/ru/docs/examples/frame/executors.md)
- [Разрешить статистику и запретить выгрузку](/foldy/ru/docs/examples/frame/executor-errors.md)

[`Frame.ExecutorService`](/foldy/ru/docs/reference/frame/Frame.ExecutorService.md) · [`Frame.Executor.make`](/foldy/ru/docs/reference/frame/Frame.Executor.make.md) · [`Frame.Executor.of`](/foldy/ru/docs/reference/frame/Frame.Executor.of.md) · [`Frame.local`](/foldy/ru/docs/reference/frame/Frame.local.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/executor.ts#L23)
