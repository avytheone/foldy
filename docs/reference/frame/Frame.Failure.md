# Frame.Failure

`@foldy/frame` · type

The union of failures introduced by execution. Match on `_tag` in Effect. Source and sink errors retain their own types.

```ts
import type { Frame } from "@foldy/frame"
```

`Frame.Failure`

## TypeScript

```ts
type FrameError = InvalidPlan | DataViolation | UnsupportedOperation | ExportDenied | OutputLimitExceeded | ExecutionFailed | ExpiredMaterialization | TargetExists;
```

```ts
message: string
_tag: "ExpiredMaterialization" | "InvalidPlan" | "DataViolation" | "UnsupportedOperation" | "ExportDenied" | "OutputLimitExceeded" | "ExecutionFailed" | "TargetExists"
```

- [`Frame.Failure._tag`](/foldy/docs/reference/frame/Frame.Failure/#member-_tag) — Discriminant for `Effect.catchTag`. Match the literal shown in the type.
- [`Frame.Failure.message`](/foldy/docs/reference/frame/Frame.Failure/#member-message) — Text for a diagnostic. Base program logic on the tag and any structured fields.

### Other import paths

- `import type { Failure } from "@foldy/frame/adapter"` · `Failure`

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const data = Frame.fromRows([{ x: 0 }])
const failure = Frame.collect(Frame.select(data, $ => ({ bad: $.x.div(0) }))).pipe(
  Effect.flip,
  Effect.provide(Frame.local),
)
const error: Frame.Failure = await Effect.runPromise(failure)
console.log(JSON.stringify(error instanceof Frame.DataViolation ? error.rule : error._tag))
```

Expected output

```json
"division-by-zero"
```

## Behavior

`Frame.Error<typeof plan>` covers only the source. A read adds this union, which is called `FrameError` in the underlying signatures. The test uses `Effect.flip` to inspect a known failure. If the read succeeds instead, the entire array becomes the error of the flipped Effect and of any surrounding `Effect.gen` that yields it. When both outcomes are possible, prefer `Effect.catchTag` or `Effect.result`.

## Troubleshooting

- [`Frame.InvalidPlan`](/foldy/docs/troubleshooting/#Frame.InvalidPlan) — Inspect the message, parameters, conflicting output names and expressions reused from another scope. Reproduce with `Frame.check`.
- [`Frame.UnsupportedOperation`](/foldy/docs/troubleshooting/#Frame.UnsupportedOperation) — Read `operation`. Check the source, each plan step and the final operation against [Polars capabilities](/foldy/docs/polars.md).
- [`Frame.OutputLimitExceeded`](/foldy/docs/troubleshooting/#Frame.OutputLimitExceeded) — The result exceeds `maxRows`. Use `Frame.preview` to request a prefix, or [process rows incrementally](/foldy/docs/large-inputs.md).
- [`Frame.ExpiredMaterialization`](/foldy/docs/troubleshooting/#Frame.ExpiredMaterialization) — Consume the derived query inside `Frame.withMaterialized`.
- [`Frame.ExportDenied`](/foldy/docs/troubleshooting/#Frame.ExportDenied) — The active executor forbids this write. Check the application’s export policy.
- [`Frame.TargetExists`](/foldy/docs/troubleshooting/#Frame.TargetExists) — Choose a new path or explicitly authorize replacement. A retry in create mode still conflicts.
- [`Frame.ExecutionFailed`](/foldy/docs/troubleshooting/#Frame.ExecutionFailed) — Inspect `cause` in a trusted diagnostic context. Verify the file format and backend installation.

## See also

- [Diagnose a failed query](/foldy/docs/troubleshooting.md)

[`Frame.Error`](/foldy/docs/reference/frame/Frame.Error.md) · [`Frame.InvalidPlan`](/foldy/docs/reference/frame/Frame.InvalidPlan.md) · [`Frame.DataViolation`](/foldy/docs/reference/frame/Frame.DataViolation.md) · [`Frame.UnsupportedOperation`](/foldy/docs/reference/frame/Frame.UnsupportedOperation.md) · [`Frame.ExportDenied`](/foldy/docs/reference/frame/Frame.ExportDenied.md) · [`Frame.OutputLimitExceeded`](/foldy/docs/reference/frame/Frame.OutputLimitExceeded.md) · [`Frame.ExecutionFailed`](/foldy/docs/reference/frame/Frame.ExecutionFailed.md) · [`Frame.ExpiredMaterialization`](/foldy/docs/reference/frame/Frame.ExpiredMaterialization.md) · [`Frame.TargetExists`](/foldy/docs/reference/frame/Frame.TargetExists.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/errors.ts#L33)
