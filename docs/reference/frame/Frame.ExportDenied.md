# Frame.ExportDenied

`@foldy/frame` · class

The executor’s policy forbids this export. The `message` explains the restriction.

```ts
import { Frame } from "@foldy/frame"
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect, Layer } from "effect"
import { Frame } from "@foldy/frame"

const policy = Frame.Executor.make({
  check: () => Effect.void,
  execute: () => Effect.fail(new Frame.ExportDenied({ message: "private" })),
})
const read = Frame.collect(Frame.fromRows([{ x: 1 }])).pipe(
  Effect.flip,
  Effect.provide(Layer.succeed(Frame.Executor, policy)),
)
console.log(JSON.stringify((await Effect.runPromise(read))._tag))
```

Expected output

```json
"ExportDenied"
```

## Behavior

A successful `Frame.check` does not grant export permission. For example, `Polars.layerReadOnly` allows supported reads but refuses native writes before opening the input. Request an authorized output or change the operation.

## TypeScript

```ts
new (args: { readonly message: string; }): ExportDenied
```

```ts
message: string
_tag: "ExportDenied"
```

- [`Frame.ExportDenied._tag`](/foldy/docs/reference/frame/Frame.ExportDenied/#member-_tag) — Discriminant for `Effect.catchTag`. Match the literal shown in the type.
- [`Frame.ExportDenied.message`](/foldy/docs/reference/frame/Frame.ExportDenied/#member-message) — Text for a diagnostic. Base program logic on the tag and any structured fields.

### Other import paths

- `import type { ExportDenied } from "@foldy/frame/adapter"` · `ExportDenied`

## Troubleshooting

- [`Frame.ExportDenied`](/foldy/docs/troubleshooting/#Frame.ExportDenied) — The active executor forbids this write. Check the application’s export policy.

## See also

- [Writing an adapter](/foldy/docs/adapters.md)

- [Allow a statistic, deny an export](/foldy/docs/examples/frame/executor-errors.md)

[`Frame.write`](/foldy/docs/reference/frame/Frame.write.md) · [`Polars.layerReadOnly`](/foldy/docs/reference/polars/Polars.layerReadOnly.md) · [`Frame.UnsupportedOperation`](/foldy/docs/reference/frame/Frame.UnsupportedOperation.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/errors.ts#L14)
