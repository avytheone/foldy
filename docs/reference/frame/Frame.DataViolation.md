# Frame.DataViolation

`@foldy/frame` · class

The data violates a rule during execution. Check `rule` for the failed invariant and `message` for context.

```ts
import { Frame } from "@foldy/frame"
```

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

A zero divisor is valid data in some domains. In that case choose `Frame.ratio` and preserve a null result. If it indicates corruption, keep `expr.div` and reject the batch. A clean preview cannot certify the remaining records.

## TypeScript

```ts
new (args: { readonly rule: string; readonly message: string; }): DataViolation
```

```ts
message: string
_tag: "DataViolation"
rule: string
```

- [`Frame.DataViolation._tag`](/foldy/docs/reference/frame/Frame.DataViolation/#member-_tag) — Discriminant for `Effect.catchTag`. Match the literal shown in the type.
- [`Frame.DataViolation.message`](/foldy/docs/reference/frame/Frame.DataViolation/#member-message) — Text for a diagnostic. Base program logic on the tag and any structured fields.
- [`Frame.DataViolation.rule`](/foldy/docs/reference/frame/Frame.DataViolation/#member-rule) — Failed invariant such as `duplicate-join-key`. Search for the code to find a check and a remedy.

### Other import paths

- `import type { DataViolation } from "@foldy/frame/adapter"` · `DataViolation`

## Troubleshooting

- [`duplicate-join-key`](/foldy/docs/troubleshooting/#duplicate-join-key) — `Frame.join` found a repeated key on a constrained side. Check revisions and key granularity before changing cardinality.
- [`duplicate-diff-key`](/foldy/docs/troubleshooting/#duplicate-diff-key) — `Frame.diff` needs one row per key in each snapshot. Compare at the right level or aggregate first.
- [`missing-diff-key`](/foldy/docs/troubleshooting/#missing-diff-key) — A comparison key is absent or missing. Reject or repair incomplete identities before `Frame.diff`.
- [`missing-index-key`](/foldy/docs/troubleshooting/#missing-index-key) — `Frame.indexBy` could not locate a requested key. Check spelling, value types and the missing-key policy.
- [`position-out-of-bounds`](/foldy/docs/troubleshooting/#position-out-of-bounds) — A `Frame.takeAt` position falls outside the result. Check earlier filters and the count after sorting.
- [`unknown-pivot-category`](/foldy/docs/troubleshooting/#unknown-pivot-category) — `Frame.pivot` encountered a category outside the declared set. Map it explicitly or revise the output columns.
- [`duplicate-pivot-cell`](/foldy/docs/troubleshooting/#duplicate-pivot-cell) — Several values target one output cell. Add a key or aggregate them before `Frame.pivot`.
- [`invalid-date`](/foldy/docs/troubleshooting/#invalid-date) — Check the complete Gregorian date, including its leap day. For review, use `Time.parseDate` with `onInvalid: "null"` and keep the original text.
- [`invalid-instant`](/foldy/docs/troubleshooting/#invalid-instant) — Check the calendar, seconds, precision and Z or explicit offset. `Time.localDate` requires integer Unix milliseconds.
- [`local-date-range`](/foldy/docs/troubleshooting/#local-date-range) — Applying the zone put the year outside 0001–9999. Check the incoming instant and the chosen zone.
- [`non-text-operand`](/foldy/docs/troubleshooting/#non-text-operand) — A text operation received a non-string value. Decode and validate the input field first.
- [`division-by-zero`](/foldy/docs/troubleshooting/#division-by-zero) — The divisor is zero. Use `Frame.ratio` if the intended result is missing, or reject the observation.
- [`numeric-domain`](/foldy/docs/troubleshooting/#numeric-domain) — Check finite operands. `expr.log` needs a positive argument and `expr.sqrt` a nonnegative one. Guard the expression with `Frame.ifElse`.
- [`numeric-range`](/foldy/docs/troubleshooting/#numeric-range) — A numerical function produced a nonfinite value. Inspect magnitudes, units and especially the input to `expr.exp`.
- [`non-numeric-operand`](/foldy/docs/troubleshooting/#non-numeric-operand) — Exact arithmetic or `Num.abs` received a nonnumeric operand. Decode numeric text at input.
- [`non-finite-arithmetic-input`](/foldy/docs/troubleshooting/#non-finite-arithmetic-input) — An infinite value or NaN entered exact arithmetic. Check that the input schema requires finite numbers.
- [`incompatible-scalar-types`](/foldy/docs/troubleshooting/#incompatible-scalar-types) — A rational value cannot be ordered against a nonnumeric one. Convert both to the same numerical domain.
- [`unordered-arithmetic-input`](/foldy/docs/troubleshooting/#unordered-arithmetic-input) — An exact comparison encountered NaN. Validate before applying the predicate.
- [`unordered-sort-key`](/foldy/docs/troubleshooting/#unordered-sort-key) — A sort key evaluated to NaN. Validate or repair the expression before `Frame.orderBy`.
- [`negative-weight`](/foldy/docs/troubleshooting/#negative-weight) — `Frame.weightedMean` encountered a negative weight. Check units and the interpretation of weights.
- [`non-finite-aggregate-input`](/foldy/docs/troubleshooting/#non-finite-aggregate-input) — A reduction requiring finite numbers received NaN or infinity. Check participating cells and generated features.
- [`non-numeric-aggregate-input`](/foldy/docs/troubleshooting/#non-numeric-aggregate-input) — `Stats.histogram` received a nonnumeric value other than null. Normalize optional fields explicitly.
- [`non-scalar-aggregate-input`](/foldy/docs/troubleshooting/#non-scalar-aggregate-input) — `Frame.nUnique` needs scalar values. Select the identifier inside the object.
- [`unordered-aggregate-input`](/foldy/docs/troubleshooting/#unordered-aggregate-input) — An ordered reduction encountered NaN. Check the sort domain before computing extremes or quantiles.
- [`indeterminate-quantile`](/foldy/docs/troubleshooting/#indeterminate-quantile) — Interpolation would span negative and positive infinity. Check the observations before choosing a quantile rule.
- [`unsafe-count`](/foldy/docs/troubleshooting/#unsafe-count) — A count exceeds `Number.MAX_SAFE_INTEGER`. Split the work and combine counts using an exact representation.
- [`projection-column-collision`](/foldy/docs/troubleshooting/#projection-column-collision) — A scoring output name already exists on a row. Choose a fresh `as` or axis name.
- [`finite-projection-binding`](/foldy/docs/troubleshooting/#finite-projection-binding) — A model input evaluated to a missing, nonnumeric or nonfinite value. Check the scoring expressions and data.
- [`finite-projection-result`](/foldy/docs/troubleshooting/#finite-projection-result) — A predicted value or component score is nonfinite. Check scale, exposure and extrapolation.

## See also

- [Diagnose a failed query](/foldy/docs/troubleshooting.md)

[`Frame.Failure`](/foldy/docs/reference/frame/Frame.Failure.md) · [`Frame.InvalidPlan`](/foldy/docs/reference/frame/Frame.InvalidPlan.md) · [`Frame.join`](/foldy/docs/reference/frame/Frame.join.md) · [`Frame.ratio`](/foldy/docs/reference/frame/Frame.ratio.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/errors.ts#L5)
