# Frame.ExpiredMaterialization

`@foldy/frame` · class

A read tried to open a snapshot after the owning scope closed. It has no additional payload.

```ts
import { Frame } from "@foldy/frame"
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const plan = Frame.fromRows([{ x: 1 }])
const check = Effect.gen(function* () {
  const expired = yield* Effect.scoped(Frame.materialize(plan))
  const error = yield* Effect.flip(Frame.collect(expired))
  return error instanceof Frame.ExpiredMaterialization && error._tag
})
const run = check.pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(run)))
```

Expected output

```json
"ExpiredMaterialization"
```

## Behavior

The example deliberately leaks a snapshot. To fix it, move `Frame.collect` inside the scope or use `Frame.withMaterialized`. A derived plan or stream can retain the same expired reference.

## TypeScript

```ts
new (args: void): ExpiredMaterialization
```

```ts
message: string
_tag: "ExpiredMaterialization"
```

- [`Frame.ExpiredMaterialization._tag`](/foldy/docs/reference/frame/Frame.ExpiredMaterialization/#member-_tag) — Discriminant for `Effect.catchTag`. Match the literal shown in the type.
- [`Frame.ExpiredMaterialization.message`](/foldy/docs/reference/frame/Frame.ExpiredMaterialization/#member-message) — Text for a diagnostic. Base program logic on the tag and any structured fields.

### Other import paths

- `import type { ExpiredMaterialization } from "@foldy/frame/adapter"` · `ExpiredMaterialization`

## Troubleshooting

- [`Frame.ExpiredMaterialization`](/foldy/docs/troubleshooting/#Frame.ExpiredMaterialization) — Consume the derived query inside `Frame.withMaterialized`.

## See also

- [Streams and snapshots](/foldy/docs/streams-and-snapshots.md)

[`Frame.materialize`](/foldy/docs/reference/frame/Frame.materialize.md) · [`Frame.withMaterialized`](/foldy/docs/reference/frame/Frame.withMaterialized.md) · [`Frame.Materialized`](/foldy/docs/reference/frame/Frame.Materialized.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/errors.ts#L28)
