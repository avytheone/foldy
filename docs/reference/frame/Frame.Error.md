# Frame.Error

`@foldy/frame` · type

Extract source failures from a frame type. `Frame.Error<typeof plan>` can be `never` even when executing the plan can fail.

```ts
import type { Frame } from "@foldy/frame"
```

`Frame.Error`

## TypeScript

```ts
type Error<T> = T extends Frame<object, infer E, unknown> ? E : never;
```

### Other import paths

- `import type { Error } from "@foldy/frame/adapter"` · `Error`

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Context, Effect } from "effect"
import { Frame } from "@foldy/frame"

class Feed extends Context.Service<Feed, number>()("Feed") {}
const data = Frame.fromEffect(Effect.gen(function* () {
  const x = yield* Feed
  if (x < 0) return yield* Effect.fail("negative" as const)
  return [{ x }]
}))
type SourceError = Frame.Error<typeof data>      // "negative"
type Services = Frame.Services<typeof data>      // Feed

const read = Frame.collect(data).pipe(
  Effect.provideService(Feed, 4),
  Effect.provide(Frame.local),
)
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Expected output

```json
[{"x":4}]
```

## Behavior

A decoding failure belongs here. A duplicate key discovered by a join belongs to `Frame.Failure`. Reading with a sink can also add its own errors.

On the intermediate `Frame.Grouped`, `Frame.Error` yields `never`. Inspect the input or the output of `Frame.summarize` to see the retained error type.

## See also

- [Errors and requirements in Effect](/foldy/docs/effect-and-errors.md)

[`Frame.Services`](/foldy/docs/reference/frame/Frame.Services.md) · [`Frame.Failure`](/foldy/docs/reference/frame/Frame.Failure.md) · [`Frame.collect`](/foldy/docs/reference/frame/Frame.collect.md) · [`Frame.Grouped`](/foldy/docs/reference/frame/Frame.Grouped.md) · [`Frame`](/foldy/docs/reference/frame/Frame.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/frame.ts#L21)
