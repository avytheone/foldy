# Frame.Executor.of

`@foldy/frame` · function

Проверяет полноту реализации исполнителя средствами типов сервиса Effect. Все методы должны быть заданы.

```ts
import { Frame } from "@foldy/frame"
```

```text
Frame.Executor.of({ ...base, execute })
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

Возвращает переданную реализацию. Подходит для обёртки сервиса с сохранением всех возможностей. Чтобы получить обработчики неподдерживаемых операций по умолчанию, используйте `Frame.Executor.make`.

При реализации исполнителя сохраняйте `E` и `R` входного плана. Зависимости самого исполнителя предоставьте при сборке слоя. Для неподдерживаемой операции верните явную ошибку. Даже после успешного `check` возможны ошибки данных, физических типов или политики выгрузки.

## TypeScript

```ts
(this: void, self: ExecutorService): ExecutorService
```

## См. также

- [Свой адаптер](/foldy/ru/docs/adapters.md)

- [Посчитать выданные строки](/foldy/ru/docs/examples/frame/executors.md)

[`Frame.Executor.make`](/foldy/ru/docs/reference/frame/Frame.Executor.make.md) · [`Frame.ExecutorService`](/foldy/ru/docs/reference/frame/Frame.ExecutorService.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/executor.ts#L23)
