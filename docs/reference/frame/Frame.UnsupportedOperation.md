# Frame.UnsupportedOperation

`@foldy/frame` · class

The selected executor has no implementation for `operation`. Foldy does not switch automatically.

```ts
import { Frame } from "@foldy/frame"
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const data = Frame.fromRows([{ x: 0 }])
const failure = Frame.write(data, Frame.fileTarget("parquet", "out.parquet")).pipe(
  Effect.flip,
  Effect.provide(Frame.local),
)
const error: Frame.Failure = await Effect.runPromise(failure)
console.log(JSON.stringify(error instanceof Frame.UnsupportedOperation ? error.operation : error._tag))
```

Expected output

```json
"frame.write"
```

## Behavior

Check the source as well as the final operation. `Frame.local` can read arrays but cannot write a native Parquet target. Polars handles Parquet but has no snapshot or row stream. Switch only if the new executor supports the entire plan.

## TypeScript

```ts
new (args: { readonly operation: string; }): UnsupportedOperation
```

```ts
message: string
_tag: "UnsupportedOperation"
operation: string
```

- [`Frame.UnsupportedOperation._tag`](/foldy/docs/reference/frame/Frame.UnsupportedOperation/#member-_tag) — Discriminant for `Effect.catchTag`. Match the literal shown in the type.
- [`Frame.UnsupportedOperation.message`](/foldy/docs/reference/frame/Frame.UnsupportedOperation/#member-message) — Text for a diagnostic. Base program logic on the tag and any structured fields.
- [`Frame.UnsupportedOperation.operation`](/foldy/docs/reference/frame/Frame.UnsupportedOperation/#member-operation) — Name of the unsupported operation reported by the selected executor.

### Other import paths

- `import type { UnsupportedOperation } from "@foldy/frame/adapter"` · `UnsupportedOperation`

## Troubleshooting

- [`Frame.UnsupportedOperation`](/foldy/docs/troubleshooting/#Frame.UnsupportedOperation) — Read `operation`. Check the source, each plan step and the final operation against [Polars capabilities](/foldy/docs/polars.md).

## See also

- [Polars and Parquet](/foldy/docs/polars.md)

[`Frame.check`](/foldy/docs/reference/frame/Frame.check.md) · [`Frame.Executor.make`](/foldy/docs/reference/frame/Frame.Executor.make.md) · [`Frame.local`](/foldy/docs/reference/frame/Frame.local.md) · [`Polars.layer`](/foldy/docs/reference/polars/Polars.layer.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/errors.ts#L10)
