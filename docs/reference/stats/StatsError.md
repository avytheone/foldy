# StatsError

`@foldy/stats` · class

Match the `StatsError` tag and inspect `reason`. Optional `row` is one-based. For the selected role or feature, check `typeof error.column === "string"` first. On Bun 1.4.4 an omitted column can expose a numeric Error location despite the declared `column?: string`.

```ts
import { StatsError } from "@foldy/stats"
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type StatsError, type StatsErrorReason } from "@foldy/stats"

const data = Frame.fromRows<{ x: number }>([])
const read = data.pipe(
  Stats.describe({ value: $ => $.x }),
  Effect.catchTag("StatsError", (e: StatsError) => {
    const reason: StatsErrorReason = e.reason
    return Effect.succeed(reason)
  }),
  Effect.provide(Frame.local),
)
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Expected output

```json
"InsufficientData"
```

## Behavior

Keep source and executor errors separate. An invalid probability is `InvalidArgument`, a nonfinite observation is `InvalidObservation` and too few complete rows give `InsufficientData`. A selector throwing during preparation can preserve the original error in `cause`.

## TypeScript

```ts
new (args: { readonly message: string; readonly reason: StatsErrorReason; readonly row?: number; readonly column?: string; readonly cause?: unknown; }): StatsError
```

```ts
message: string
cause?: unknown
_tag: "StatsError"
reason: StatsErrorReason
row?: number
column?: string
```

- [`StatsError._tag`](/foldy/docs/reference/stats/StatsError/#member-_tag) — Discriminant for `Effect.catchTag`. Match the literal shown in the type.
- [`StatsError.message`](/foldy/docs/reference/stats/StatsError/#member-message) — Text for a diagnostic. Base program logic on the tag and any structured fields.
- [`StatsError.reason`](/foldy/docs/reference/stats/StatsError/#member-reason) — Analysis failure code. For example, `InsufficientData` calls for checking complete cases, while `SingularDesign` points to redundant predictor information.
- [`StatsError.row`](/foldy/docs/reference/stats/StatsError/#member-row) — When supplied by the sample reader, one-based position in the projected input before dropping missing rows. Earlier filters can change the position.
- [`StatsError.column`](/foldy/docs/reference/stats/StatsError/#member-column) — Name used by the projection. When omitted, Bun can expose a numeric source-code column on the error object. Guard with `typeof error.column === "string"`.
- [`StatsError.cause`](/foldy/docs/reference/stats/StatsError/#member-cause) — Optional original exception, for example when a user selector throws.

## Troubleshooting

- [`StatsError.InvalidArgument`](/foldy/docs/troubleshooting/#StatsError.InvalidArgument) — Review options including probability bounds, sample policy, iteration limits and method names.
- [`StatsError.InvalidObservation`](/foldy/docs/troubleshooting/#StatsError.InvalidObservation) — Inspect the selected role. Check its domain, duplicate identifiers and gaps in time keys.
- [`StatsError.InsufficientData`](/foldy/docs/troubleshooting/#StatsError.InsufficientData) — Count complete rows per group or periods available at the first forecast cutoff.
- [`StatsError.ConstantSample`](/foldy/docs/troubleshooting/#StatsError.ConstantSample) — Check spread after filtering, including within-group variation or paired differences.
- [`StatsError.SingularDesign`](/foldy/docs/troubleshooting/#StatsError.SingularDesign) — Look for redundant predictors, duplicate columns, a second intercept or dependent constraints.
- [`StatsError.NoConvergence`](/foldy/docs/troubleshooting/#StatsError.NoConvergence) — Inspect separation, scaling and model choice before increasing iterations.
- [`StatsError.NumericRange`](/foldy/docs/troubleshooting/#StatsError.NumericRange) — Inspect extreme values, units and the representable spacing of future time keys.
- [`StatsError.SelectorFailed`](/foldy/docs/troubleshooting/#StatsError.SelectorFailed) — Inspect the original cause and the callback for the named role.

## See also

- [Diagnose a failed query](/foldy/docs/troubleshooting.md)

[`StatsErrorReason`](/foldy/docs/reference/stats/StatsErrorReason.md) · [`SampleOptions`](/foldy/docs/reference/stats/SampleOptions.md) · [`Frame.Failure`](/foldy/docs/reference/frame/Frame.Failure.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/error.ts#L6)
