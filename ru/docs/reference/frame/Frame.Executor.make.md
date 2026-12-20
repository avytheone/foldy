# Frame.Executor.make

`@foldy/frame` · function

Создаёт исполнитель по обязательным методам `check` и `execute`. Пропущенные `stream`, `write`, `materialize` и `quantile` при обращении дают `Frame.UnsupportedOperation`.

```ts
import { Frame } from "@foldy/frame"
```

```text
Frame.Executor.make({ check, execute })
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect, Layer } from "effect"
import { Frame } from "@foldy/frame"

const policy = Frame.Executor.make({
  check: () => Effect.void,
  execute: () => Effect.fail(new Frame.ExportDenied({ message: "private" })),
})
const read = Frame.collect(Frame.fromRows([{ x: 1 }])).pipe(
  Effect.flip,
  Effect.provide(Layer.succeed(Frame.Executor, policy)),
)
console.log(JSON.stringify((await Effect.runPromise(read))._tag))
```

Результат

```json
"ExportDenied"
```

## Поведение

При реализации исполнителя сохраняйте `E` и `R` входного плана. Зависимости самого исполнителя предоставьте при сборке слоя. Для неподдерживаемой операции верните явную ошибку. Даже после успешного `check` возможны ошибки данных, физических типов или политики выгрузки.

## TypeScript

```ts
(operations: Operations): ExecutorService
```

### Типы из сигнатуры

```ts
type Operations = Pick<ExecutorService, RequiredOperations> & Partial<Omit<ExecutorService, RequiredOperations>>;
```

```ts
type RequiredOperations = "check" | "execute";
```

## См. также

- [Свой адаптер](/foldy/ru/docs/adapters.md)

- [Разрешить статистику и запретить выгрузку](/foldy/ru/docs/examples/frame/executor-errors.md)

[`Frame.Executor.of`](/foldy/ru/docs/reference/frame/Frame.Executor.of.md) · [`Frame.ExecutorService`](/foldy/ru/docs/reference/frame/Frame.ExecutorService.md) · [`Frame.UnsupportedOperation`](/foldy/ru/docs/reference/frame/Frame.UnsupportedOperation.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/executor.ts#L25)
