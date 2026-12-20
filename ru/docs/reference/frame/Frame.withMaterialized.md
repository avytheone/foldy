# Frame.withMaterialized

`@foldy/frame` · function

Читает план один раз, даёт нескольким расчётам общий снимок и освобождает его по завершении Effect, который вернула функция.

```ts
import { Frame } from "@foldy/frame"
```

```text
Frame.withMaterialized(plan, use)
plan.pipe(Frame.withMaterialized(use))
```

Результат `Effect.Effect<B, E | E2 | Frame.Failure, Exclude<R | R2, Scope.Scope> | Frame.Executor>`

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

### Прямой вызов

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

let reads = 0
const plan = Frame.fromEffect(Effect.sync(() => [{ n: ++reads }]))
const summarize = (snapshot: Frame.Materialized<{ n: number }>) => Effect.all([
  Frame.collect(snapshot),
  Frame.preview(snapshot, { rows: 1 }),
])
const report = Frame.withMaterialized(plan, summarize)
const rows = await Effect.runPromise(report.pipe(Effect.provide(Frame.local)))
console.log(JSON.stringify({ rows, reads }))
```

### Внутри pipe

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

let reads = 0
const plan = Frame.fromEffect(Effect.sync(() => [{ n: ++reads }]))
const summarize = (snapshot: Frame.Materialized<{ n: number }>) => Effect.all([
  Frame.collect(snapshot),
  Frame.preview(snapshot, { rows: 1 }),
])
const report = plan.pipe(Frame.withMaterialized(summarize))
const rows = await Effect.runPromise(report.pipe(Effect.provide(Frame.local)))
console.log(JSON.stringify({ rows, reads }))
```

### Результат обоих вариантов

```json
{"rows":[[{"n":1}],[{"n":1}]],"reads":1}
```

## Что можно вынести за пределы области?

Функция `use` получает `Frame.Materialized<A>`. Чтение исходных данных уже состоялось. К снимку применимы обычные преобразования и чтение. Возвращайте вычисленные данные `B`. Если вынести ленивый план или незапущенный поток, который ссылается на снимок, последующее чтение приведёт к `Frame.ExpiredMaterialization`.

Функция предоставляет `Scope` и объединяет `E, R` источника с `E2, R2` вычисления. Освобождение происходит при успехе, ошибке и прерывании. Если чтение не удалось, `use` не запускается. Повторный запуск внешнего Effect создаёт свежий снимок.

## Ограничения и ошибки

`Frame.local` хранит весь результат в памяти, включая пропуски. У снимка свой массив, но объекты могут быть общими с источником. Считайте их неизменяемыми. Запросить можно и пустой снимок. Для собственной области используйте `Frame.materialize`. Polars не поддерживает материализацию.

## TypeScript

Перегрузка 1

```ts
<A extends object, B, E2, R2>(use: (snapshot: Frame.Materialized<A>) => Effect.Effect<B, E2, R2>): <E, R>(self: Frame<A, E, R>) => Result<B, E | E2, Exclude<R | R2, Scope.Scope>>
```

Перегрузка 2

```ts
<A extends object, E, R, B, E2, R2>(self: Frame<A, E, R>, use: (snapshot: Frame.Materialized<A>) => Effect.Effect<B, E2, R2>): Result<B, E | E2, Exclude<R | R2, Scope.Scope>>
```

### Типы из сигнатуры

```ts
type Result<A, E, R> = Effect.Effect<A, E | FrameError, R | Executor>;
```

### Другие пути импорта

- `import type { withMaterialized } from "@foldy/frame/adapter"` · `typeof withMaterialized`

## См. также

- [Потоки и снимки](/foldy/ru/docs/streams-and-snapshots.md)

- [Можно ли загрузить каталог?](/foldy/ru/docs/examples/quality/catalog.md)
- [Что пропустили при пересчёте?](/foldy/ru/docs/examples/frame/outer-reconciliation.md)
- [Какая цена действовала на кассе?](/foldy/ru/docs/examples/quality/prices-at-sale.md)

[`Frame.materialize`](/foldy/ru/docs/reference/frame/Frame.materialize.md) · [`Frame.Materialized`](/foldy/ru/docs/reference/frame/Frame.Materialized.md) · [`Frame.ExpiredMaterialization`](/foldy/ru/docs/reference/frame/Frame.ExpiredMaterialization.md) · [`Frame.collect`](/foldy/ru/docs/reference/frame/Frame.collect.md) · [`Frame.fromEffect`](/foldy/ru/docs/reference/frame/Frame.fromEffect.md) · [`Frame`](/foldy/ru/docs/reference/frame/Frame.md) · [`Frame.Failure`](/foldy/ru/docs/reference/frame/Frame.Failure.md) · [`Frame.Executor`](/foldy/ru/docs/reference/frame/Frame.Executor.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/execution.ts#L85)
