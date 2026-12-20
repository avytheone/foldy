# Frame.Services

`@foldy/frame` · type

Extract the context required by the source and decoder. Execution needs `Frame.Executor` in addition to this type.

```ts
import type { Frame } from "@foldy/frame"
```

`Frame.Services`

## TypeScript

```ts
type Services<T> = T extends Frame<object, unknown, infer R> ? R : never;
```

### Other import paths

- `import type { Services } from "@foldy/frame/adapter"` · `Services`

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

An array with no decoder has `never` here. A CSV path also needs a file system. For two inputs, requirements are combined as a union and the caller must provide services for both.

On `Frame.Grouped`, `Frame.Services` yields `never` even for a file source. Check before `Frame.groupBy` or after `Frame.summarize` to see the actual requirements.

## See also

- [Errors and requirements in Effect](/foldy/docs/effect-and-errors.md)

[`Frame.Error`](/foldy/docs/reference/frame/Frame.Error.md) · [`Frame.Executor`](/foldy/docs/reference/frame/Frame.Executor.md) · [`Frame.local`](/foldy/docs/reference/frame/Frame.local.md) · [`Frame.Grouped`](/foldy/docs/reference/frame/Frame.Grouped.md) · [`Frame`](/foldy/docs/reference/frame/Frame.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/frame.ts#L23)
