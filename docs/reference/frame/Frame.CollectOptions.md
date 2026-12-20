# Frame.CollectOptions

`@foldy/frame` · type

Set a ceiling on the number of output rows accepted by a full read. Omitting `maxRows` removes the ceiling.

```ts
import type { Frame } from "@foldy/frame"
```

`Frame.CollectOptions`

## TypeScript

```ts
interface CollectOptions {
    readonly maxRows?: number;
}
```

- [`Frame.CollectOptions.maxRows`](/foldy/docs/reference/frame/Frame.CollectOptions/#member-maxRows) — Nonnegative safe integer. Without a cap, collection can consume all available memory. One extra row gives `Frame.OutputLimitExceeded` and no partial result.

### Other import paths

- `import type { CollectOptions } from "@foldy/frame/adapter"` · `CollectOptions`

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const plan = Frame.fromRows([{ id: 1 }, { id: 2 }])
const read = (options: Frame.CollectOptions) =>
  Frame.collect(plan, options).pipe(
    Effect.catchTag("OutputLimitExceeded", (e: Frame.OutputLimitExceeded) =>
      Effect.succeed({ overflow: e.maxRows })),
  )
const both = Effect.all([read({ maxRows: 2 }), read({ maxRows: 1 })])
const results = await Effect.runPromise(
  both.pipe(Effect.provide(Frame.local)),
)
console.log(JSON.stringify(results))
```

Expected output

```json
[[{"id":1},{"id":2}],{"overflow":1}]
```

## Behavior

Use a nonnegative safe integer. Exactly that many rows succeed. One more gives `Frame.OutputLimitExceeded`. The bound does not restrict the size of upstream joins or sets.

## See also

- [Process a large input incrementally](/foldy/docs/large-inputs.md)

[`Frame.collect`](/foldy/docs/reference/frame/Frame.collect.md) · [`Frame.OutputLimitExceeded`](/foldy/docs/reference/frame/Frame.OutputLimitExceeded.md) · [`Frame.preview`](/foldy/docs/reference/frame/Frame.preview.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/execution.ts#L13)
