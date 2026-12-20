# StatsErrorReason

`@foldy/stats` · type

The finite set of statistical failure reasons. Use it for an exhaustive switch on `error.reason`, independently of the human-readable message.

```ts
import type { StatsErrorReason } from "@foldy/stats"
```

## TypeScript

```ts
type StatsErrorReason = "InvalidArgument" | "InvalidObservation" | "InsufficientData" | "ConstantSample" | "SingularDesign" | "NoConvergence" | "NumericRange" | "SelectorFailed";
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

Check arguments and selected roles first. `ConstantSample` requires variation. `SingularDesign` points to dependent predictors or constraints. `NoConvergence` can indicate separation or an exhausted iteration budget. `NumericRange` calls for checking units, scales and finite results.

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

[`StatsError`](/foldy/docs/reference/stats/StatsError.md) · [`Analysis`](/foldy/docs/reference/stats/Analysis.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/error.ts#L3)
