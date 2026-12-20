# Frame.write

`@foldy/frame` · function

Ask the executor to export the plan directly to a native target. No row array crosses into JavaScript.

```ts
import { Frame } from "@foldy/frame"
```

```text
Frame.write(plan, target)
plan.pipe(Frame.write(target))
```

Result `Effect.Effect<void, E | Frame.Failure, R | Frame.Executor>`

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

### Direct call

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

### In a pipe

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

### Expected output of either program

```json
{"rows":[{"name":"Ada"}],"secondWrite":"TargetExists"}
```

## Behavior

The executor must support both the plan and the target. For a Parquet write provide `Polars.layer`. The read-only layer reports `Frame.ExportDenied`. `Frame.local` has no native writer. For CSV or JSON Lines use `Frame.run` with a destination sink.

The default `"create"` rejects an existing path with `Frame.TargetExists`. Pass `mode: "replace"` only to replace an existing file intentionally. Describing a target does no I/O.

Writing does not drop missing values or skip an empty result. The driver determines the physical representation and can fail with `Frame.ExecutionFailed`. The example uses a temporary directory.

## TypeScript

Overload 1

```ts
(target: Target): <A extends object, E, R>(self: Frame<A, E, R>) => Result<void, E, R>
```

Overload 2

```ts
<A extends object, E, R>(self: Frame<A, E, R>, target: Target): Result<void, E, R>
```

### Supporting types

```ts
type Result<A, E, R> = Effect.Effect<A, E | FrameError, R | Executor>;
```

### Other import paths

- `import type { write } from "@foldy/frame/adapter"` · `typeof write`

## See also

- [Plan a Parquet query](/foldy/docs/parquet.md)

- [Plan a Parquet report](/foldy/docs/examples/io/parquet.md)
- [Save totals inside Polars](/foldy/docs/examples/polars/write-parquet.md)

[`Frame.Target`](/foldy/docs/reference/frame/Frame.Target.md) · [`Parquet.target`](/foldy/docs/reference/io/Parquet.target.md) · [`Frame.run`](/foldy/docs/reference/frame/Frame.run.md) · [`Polars.layer`](/foldy/docs/reference/polars/Polars.layer.md) · [`Frame.TargetExists`](/foldy/docs/reference/frame/Frame.TargetExists.md) · [`Frame`](/foldy/docs/reference/frame/Frame.md) · [`Frame.Failure`](/foldy/docs/reference/frame/Frame.Failure.md) · [`Frame.Executor`](/foldy/docs/reference/frame/Frame.Executor.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/execution.ts#L70)
