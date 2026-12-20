# Frame.write

`@foldy/frame` · function

Поручает исполнителю выгрузить план прямо в поддерживаемую им цель. Массив строк в JavaScript не передаётся.

```ts
import { Frame } from "@foldy/frame"
```

```text
Frame.write(plan, target)
plan.pipe(Frame.write(target))
```

Результат `Effect.Effect<void, E | Frame.Failure, R | Frame.Executor>`

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

### Прямой вызов

```ts
import { mkdtemp, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Parquet } from "@foldy/io"
import { Polars } from "@foldy/polars"
import pl from "nodejs-polars"

const dir = await mkdtemp(join(tmpdir(), "foldy-"))
try {
  const input = join(dir, "in.parquet")
  const output = join(dir, "out.parquet")
  pl.DataFrame({ name: ["Ada"] }).writeParquet(input)
  const scan = (path: string) =>
    Parquet.scan<{ name: string }>(path, { name: true })
  const write = Frame.write(scan(input), Parquet.target(output))
  const test = Effect.gen(function* () {
    yield* write
    const rows = yield* Frame.collect(scan(output))
    const collision = yield* Effect.flip(write)
    return { rows, secondWrite: collision instanceof Frame.TargetExists && collision._tag }
  })
  const result = await Effect.runPromise(test.pipe(Effect.provide(Polars.layer)))
  console.log(JSON.stringify(result))
} finally {
  await rm(dir, { recursive: true })
}
```

### Внутри pipe

```ts
import { mkdtemp, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Parquet } from "@foldy/io"
import { Polars } from "@foldy/polars"
import pl from "nodejs-polars"

const dir = await mkdtemp(join(tmpdir(), "foldy-"))
try {
  const input = join(dir, "in.parquet")
  const output = join(dir, "out.parquet")
  pl.DataFrame({ name: ["Ada"] }).writeParquet(input)
  const scan = (path: string) =>
    Parquet.scan<{ name: string }>(path, { name: true })
  const write = scan(input).pipe(Frame.write(Parquet.target(output)))
  const test = Effect.gen(function* () {
    yield* write
    const rows = yield* Frame.collect(scan(output))
    const collision = yield* Effect.flip(write)
    return { rows, secondWrite: collision instanceof Frame.TargetExists && collision._tag }
  })
  const result = await Effect.runPromise(test.pipe(Effect.provide(Polars.layer)))
  console.log(JSON.stringify(result))
} finally {
  await rm(dir, { recursive: true })
}
```

### Результат обоих вариантов

```json
{"rows":[{"name":"Ada"}],"secondWrite":"TargetExists"}
```

## Поведение

Исполнитель должен поддерживать и план, и цель. Для записи Parquet предоставьте `Polars.layer`. Слой только для чтения даёт `Frame.ExportDenied`. В `Frame.local` нет собственного экспорта. Для CSV или JSON Lines есть `Frame.run` и приёмники Destination.

Режим по умолчанию `"create"` отклоняет существующий путь с `Frame.TargetExists`. Передавайте `mode: "replace"` только для намеренной замены файла. Описание цели не обращается к файлу.

Запись не удаляет пропуски и не пропускает пустой результат. Физическое представление определяет драйвер. Возможна ошибка `Frame.ExecutionFailed`. Пример использует временную папку.

## TypeScript

Перегрузка 1

```ts
(target: Target): <A extends object, E, R>(self: Frame<A, E, R>) => Result<void, E, R>
```

Перегрузка 2

```ts
<A extends object, E, R>(self: Frame<A, E, R>, target: Target): Result<void, E, R>
```

### Типы из сигнатуры

```ts
type Result<A, E, R> = Effect.Effect<A, E | FrameError, R | Executor>;
```

### Другие пути импорта

- `import type { write } from "@foldy/frame/adapter"` · `typeof write`

## См. также

- [Запрос к Parquet](/foldy/ru/docs/parquet.md)

- [Составить план отчёта по Parquet](/foldy/ru/docs/examples/io/parquet.md)
- [Сохранить итоги силами Polars](/foldy/ru/docs/examples/polars/write-parquet.md)

[`Frame.Target`](/foldy/ru/docs/reference/frame/Frame.Target.md) · [`Parquet.target`](/foldy/ru/docs/reference/io/Parquet.target.md) · [`Frame.run`](/foldy/ru/docs/reference/frame/Frame.run.md) · [`Polars.layer`](/foldy/ru/docs/reference/polars/Polars.layer.md) · [`Frame.TargetExists`](/foldy/ru/docs/reference/frame/Frame.TargetExists.md) · [`Frame`](/foldy/ru/docs/reference/frame/Frame.md) · [`Frame.Failure`](/foldy/ru/docs/reference/frame/Frame.Failure.md) · [`Frame.Executor`](/foldy/ru/docs/reference/frame/Frame.Executor.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/execution.ts#L70)
