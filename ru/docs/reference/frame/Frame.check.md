# Frame.check

`@foldy/frame` · function

Проверяет, может ли выбранный исполнитель подготовить план. Строки не читаются, сервисы источника не нужны.

```ts
import { Frame } from "@foldy/frame"
```

```text
Frame.check(plan)
plan.pipe(Frame.check)
```

Результат `Effect.Effect<void, Frame.Failure, Frame.Executor>`

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

### Прямой вызов

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

let reads = 0
const plan = Frame.fromEffect(Effect.sync(() => [{ n: ++reads }]))
await Effect.runPromise(Frame.check(plan).pipe(Effect.provide(Frame.local)))
console.log(JSON.stringify({ reads }))
```

### Внутри pipe

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

let reads = 0
const plan = Frame.fromEffect(Effect.sync(() => [{ n: ++reads }]))
await Effect.runPromise(plan.pipe(Frame.check, Effect.provide(Frame.local)))
console.log(JSON.stringify({ reads }))
```

### Результат обоих вариантов

```json
{"reads":0}
```

## Поведение

Предоставьте тот же исполнитель, что и при чтении. Отсутствие файла, ошибка записи CSV, дубликат ключа соединения или запрет выгрузки могут обнаружиться позже. Неверные параметры и неподдерживаемые шаги плана могут обнаружиться уже здесь, в том числе на пустом входе.

## TypeScript

```ts
(input: Frame<object, unknown, unknown>): Result<void, never, never>
```

### Типы из сигнатуры

```ts
type Result<A, E, R> = Effect.Effect<A, E | FrameError, R | Executor>;
```

### Другие пути импорта

- `import type { check } from "@foldy/frame/adapter"` · `typeof check`

## См. также

- [От плана к результату](/foldy/ru/docs/execution-model.md)

- [Подменить отключённую кассу](/foldy/ru/docs/examples/frame/layers.md)
- [Разрешить статистику и запретить выгрузку](/foldy/ru/docs/examples/frame/executor-errors.md)

[`Frame.explain`](/foldy/ru/docs/reference/frame/Frame.explain.md) · [`Frame.Executor`](/foldy/ru/docs/reference/frame/Frame.Executor.md) · [`Frame.InvalidPlan`](/foldy/ru/docs/reference/frame/Frame.InvalidPlan.md) · [`Frame.UnsupportedOperation`](/foldy/ru/docs/reference/frame/Frame.UnsupportedOperation.md) · [`Frame`](/foldy/ru/docs/reference/frame/Frame.md) · [`Frame.Failure`](/foldy/ru/docs/reference/frame/Frame.Failure.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/execution.ts#L17)
