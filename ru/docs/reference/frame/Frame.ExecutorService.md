# Frame.ExecutorService

`@foldy/frame` · type

Полный протокол исполнителя. Метод `check` готовит план, `execute` читает массив или начало результата, `stream` выдаёт поток, `write` выгружает данные, `quantile` вычисляет квантиль серии, `materialize` создаёт снимок.

```ts
import type { Frame } from "@foldy/frame"
```

`Frame.ExecutorService`

## TypeScript

```ts
interface ExecutorService {
    readonly check: <E, R>(plan: Plan<E, R>) => Effect.Effect<void, FrameError>;
    readonly execute: <E, R>(plan: Plan<E, R>, output: Output) => Effect.Effect<ReadonlyArray<object>, E | FrameError, R>;
    readonly write: <E, R>(plan: Plan<E, R>, target: Target) => Effect.Effect<void, E | FrameError, R>;
    readonly stream: <E, R>(plan: Plan<E, R>) => Stream.Stream<object, E | FrameError, R>;
    readonly quantile: <E, R>(plan: SeriesPlan<number | null, E, R>, spec: QuantileSpec) => Effect.Effect<number | null, E | FrameError, R>;
    readonly materialize: <E, R>(plan: Plan<E, R>) => Effect.Effect<MaterializedPlan, E | FrameError, R | Scope.Scope>;
}
```

- [`Frame.ExecutorService.check`](/foldy/ru/docs/reference/frame/Frame.ExecutorService/#member-check) — Проверяет структуру плана и поддержку операций без открытия источника. При запуске возможны ошибки данных или запрет выгрузки. [Пример](/foldy/ru/docs/reference/frame/Frame.check.md)
- [`Frame.ExecutorService.execute`](/foldy/ru/docs/reference/frame/Frame.ExecutorService/#member-execute) — Возвращает строки для `Frame.collect` или `Frame.preview`. Просмотр может остановиться на заданном размере. Превышение предела сбора требует ошибки `Frame.OutputLimitExceeded`.
- [`Frame.ExecutorService.stream`](/foldy/ru/docs/reference/frame/Frame.ExecutorService/#member-stream) — Отдаёт строки для `Frame.stream` или `Frame.run`. Передавайте ошибки источника и освобождайте ресурсы даже при ранней остановке. В `Frame.Executor.make` метод необязателен. [Пример](/foldy/ru/docs/reference/frame/Frame.stream.md)
- [`Frame.ExecutorService.write`](/foldy/ru/docs/reference/frame/Frame.ExecutorService/#member-write) — Выполняет поддерживаемую нативную выгрузку. До чтения проверьте назначение и разрешения. В `Frame.Executor.make` метод необязателен. [Пример](/foldy/ru/docs/reference/frame/Frame.write.md)
- [`Frame.ExecutorService.quantile`](/foldy/ru/docs/reference/frame/Frame.ExecutorService/#member-quantile) — Вычисляет одно значение по числовой серии. Если известных наблюдений нет, вернётся `null`. В `Frame.Executor.make` метод необязателен. [Пример](/foldy/ru/docs/reference/frame/Frame.quantile.md)
- [`Frame.ExecutorService.materialize`](/foldy/ru/docs/reference/frame/Frame.ExecutorService/#member-materialize) — Хранит таблицу до закрытия переданной области видимости. Позднее чтение должно вернуть `Frame.ExpiredMaterialization`. В `Frame.Executor.make` метод необязателен. [Пример](/foldy/ru/docs/reference/frame/Frame.materialize.md)

### Другие пути импорта

- `import type { ExecutorService } from "@foldy/frame/adapter"` · `ExecutorService`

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

При реализации исполнителя сохраняйте `E` и `R` входного плана. Зависимости самого исполнителя предоставьте при сборке слоя. Для неподдерживаемой операции верните явную ошибку. Даже после успешного `check` возможны ошибки данных, физических типов или политики выгрузки.

## См. также

- [Свой адаптер](/foldy/ru/docs/adapters.md)

[`Frame.Executor.make`](/foldy/ru/docs/reference/frame/Frame.Executor.make.md) · [`Frame.Executor.of`](/foldy/ru/docs/reference/frame/Frame.Executor.of.md) · [`Plan`](/foldy/ru/docs/reference/frame/adapter/Plan.md) · [`Output`](/foldy/ru/docs/reference/frame/adapter/Output.md) · [`Frame.Failure`](/foldy/ru/docs/reference/frame/Frame.Failure.md) · [`Frame.Target`](/foldy/ru/docs/reference/frame/Frame.Target.md) · [`SeriesPlan`](/foldy/ru/docs/reference/frame/adapter/SeriesPlan.md) · [`QuantileSpec`](/foldy/ru/docs/reference/frame/adapter/QuantileSpec.md) · [`MaterializedPlan`](/foldy/ru/docs/reference/frame/adapter/MaterializedPlan.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/executor.ts#L8)
