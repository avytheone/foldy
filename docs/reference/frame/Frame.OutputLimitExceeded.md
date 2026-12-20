# Frame.OutputLimitExceeded

`@foldy/frame` · class

The result exceeds `maxRows`. Collection fails without a partial array. The error carries the requested bound, not a row count.

```ts
import { Frame } from "@foldy/frame"
```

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

Check whether an unexpected join multiplied rows. If the task really needs just the first few rows, use `Frame.preview`. An empty result fits a ceiling of zero.

## TypeScript

```ts
new (args: { readonly maxRows: number; }): OutputLimitExceeded
```

```ts
message: string
_tag: "OutputLimitExceeded"
maxRows: number
```

- [`Frame.OutputLimitExceeded._tag`](/foldy/docs/reference/frame/Frame.OutputLimitExceeded/#member-_tag) — Discriminant for `Effect.catchTag`. Match the literal shown in the type.
- [`Frame.OutputLimitExceeded.message`](/foldy/docs/reference/frame/Frame.OutputLimitExceeded/#member-message) — Text for a diagnostic. Base program logic on the tag and any structured fields.
- [`Frame.OutputLimitExceeded.maxRows`](/foldy/docs/reference/frame/Frame.OutputLimitExceeded/#member-maxRows) — The bound supplied by the caller. The actual row count can be any number above it.

### Other import paths

- `import type { OutputLimitExceeded } from "@foldy/frame/adapter"` · `OutputLimitExceeded`

## Troubleshooting

- [`Frame.OutputLimitExceeded`](/foldy/docs/troubleshooting/#Frame.OutputLimitExceeded) — The result exceeds `maxRows`. Use `Frame.preview` to request a prefix, or [process rows incrementally](/foldy/docs/large-inputs.md).

## See also

- [Process a large input incrementally](/foldy/docs/large-inputs.md)

[`Frame.CollectOptions`](/foldy/docs/reference/frame/Frame.CollectOptions.md) · [`Frame.preview`](/foldy/docs/reference/frame/Frame.preview.md) · [`Frame.limit`](/foldy/docs/reference/frame/Frame.limit.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/errors.ts#L20)
