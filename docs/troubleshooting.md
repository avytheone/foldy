# Diagnose a failed query

Start with the error tag. `Frame.InvalidPlan` means the request itself needs attention. `Frame.DataViolation` identifies a rule broken by actual values. A source may add its own error before a single row reaches the query.

## Reproduce the smallest failure

The following plan passes `Frame.check`. Its first row still fails. After [setup](/foldy/docs/start.md), run `bun failure.ts` to see the rule and an alternative policy for a day with no requests.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const data = Frame.fromRows([{ ok: 0, all: 0 }])
const strict = data.pipe(Frame.select($ => ({ rate: $.ok.div($.all) })))
const nullable = data.pipe(Frame.select($ => ({ rate: Frame.ratio($.ok, $.all) })))

const program = Effect.gen(function* () {
  yield* Frame.check(strict)
  const failure = yield* Frame.collect(strict).pipe(
    Effect.catchTag("DataViolation", e => Effect.succeed(e.rule)),
  )
  return { failure, rows: yield* Frame.collect(nullable) }
})
console.log(JSON.stringify(await Effect.runPromise(program.pipe(Effect.provide(Frame.local)))))
```

```json
{"failure":"division-by-zero","rows":[{"rate":null}]}
```

An empty denominator leaves the success rate unknown. When zero should never occur, keep strict division and investigate the producer. Silently reporting a rate of zero would conflate no requests with no successes.

Handle the tag with `Effect.catchTag` and inspect `rule`. Keep a fallback for new rules. The field’s TypeScript type is `string`. The following tables list the codes in this revision.

## Keys and row identity

| `DataViolation.rule` | What to check |
| --- | --- |
| `duplicate-join-key` | `Frame.join` found a repeated key on a constrained side. Check revisions and key granularity before changing cardinality. |
| `duplicate-diff-key` | `Frame.diff` needs one row per key in each snapshot. Compare at the right level or aggregate first. |
| `missing-diff-key` | A comparison key is absent or missing. Reject or repair incomplete identities before `Frame.diff`. |
| `missing-index-key` | `Frame.indexBy` could not locate a requested key. Check spelling, value types and the missing-key policy. |
| `position-out-of-bounds` | A `Frame.takeAt` position falls outside the result. Check earlier filters and the count after sorting. |
| `unknown-pivot-category` | `Frame.pivot` encountered a category outside the declared set. Map it explicitly or revise the output columns. |
| `duplicate-pivot-cell` | Several values target one output cell. Add a key or aggregate them before `Frame.pivot`. |

## Arithmetic and ordering

| `DataViolation.rule` | What to check |
| --- | --- |
| `invalid-date` | Check the complete Gregorian date, including its leap day. For review, use `Time.parseDate` with `onInvalid: "null"` and keep the original text. |
| `invalid-instant` | Check the calendar, seconds, precision and Z or explicit offset. `Time.localDate` requires integer Unix milliseconds. |
| `local-date-range` | Applying the zone put the year outside 0001–9999. Check the incoming instant and the chosen zone. |
| `non-text-operand` | A text operation received a non-string value. Decode and validate the input field first. |
| `division-by-zero` | The divisor is zero. Use `Frame.ratio` if the intended result is missing, or reject the observation. |
| `numeric-domain` | Check finite operands. `expr.log` needs a positive argument and `expr.sqrt` a nonnegative one. Guard the expression with `Frame.ifElse`. |
| `numeric-range` | A numerical function produced a nonfinite value. Inspect magnitudes, units and especially the input to `expr.exp`. |
| `non-numeric-operand` | Exact arithmetic or `Num.abs` received a nonnumeric operand. Decode numeric text at input. |
| `non-finite-arithmetic-input` | An infinite value or NaN entered exact arithmetic. Check that the input schema requires finite numbers. |
| `incompatible-scalar-types` | A rational value cannot be ordered against a nonnumeric one. Convert both to the same numerical domain. |
| `unordered-arithmetic-input` | An exact comparison encountered NaN. Validate before applying the predicate. |
| `unordered-sort-key` | A sort key evaluated to NaN. Validate or repair the expression before `Frame.orderBy`. |

## Reductions and model outputs

| `DataViolation.rule` | What to check |
| --- | --- |
| `negative-weight` | `Frame.weightedMean` encountered a negative weight. Check units and the interpretation of weights. |
| `non-finite-aggregate-input` | A reduction requiring finite numbers received NaN or infinity. Check participating cells and generated features. |
| `non-numeric-aggregate-input` | `Stats.histogram` received a nonnumeric value other than null. Normalize optional fields explicitly. |
| `non-scalar-aggregate-input` | `Frame.nUnique` needs scalar values. Select the identifier inside the object. |
| `unordered-aggregate-input` | An ordered reduction encountered NaN. Check the sort domain before computing extremes or quantiles. |
| `indeterminate-quantile` | Interpolation would span negative and positive infinity. Check the observations before choosing a quantile rule. |
| `unsafe-count` | A count exceeds `Number.MAX_SAFE_INTEGER`. Split the work and combine counts using an exact representation. |
| `projection-column-collision` | A scoring output name already exists on a row. Choose a fresh `as` or axis name. |
| `finite-projection-binding` | A model input evaluated to a missing, nonnumeric or nonfinite value. Check the scoring expressions and data. |
| `finite-projection-result` | A predicted value or component score is nonfinite. Check scale, exposure and extrapolation. |

## Execution, scope and output

| Tag | What to check |
| --- | --- |
| `Frame.InvalidPlan` | Inspect the message, parameters, conflicting output names and expressions reused from another scope. Reproduce with `Frame.check`. |
| `Frame.UnsupportedOperation` | Read `operation`. Check the source, each plan step and the final operation against [Polars capabilities](/foldy/docs/polars.md). |
| `Frame.OutputLimitExceeded` | The result exceeds `maxRows`. Use `Frame.preview` to request a prefix, or [process rows incrementally](/foldy/docs/large-inputs.md). |
| `Frame.ExpiredMaterialization` | Consume the derived query inside `Frame.withMaterialized`. |
| `Frame.ExportDenied` | The active executor forbids this write. Check the application’s export policy. |
| `Frame.TargetExists` | Choose a new path or explicitly authorize replacement. A retry in create mode still conflicts. |
| `Frame.ExecutionFailed` | Inspect `cause` in a trusted diagnostic context. Verify the file format and backend installation. |

## Input, encoding and publication

A `SchemaError` from an array decoder calls for checking the [original payload](/foldy/docs/validate-input.md). For `SourceError` inspect `file`, `operation` and `cause`. For `RecordError` inspect `address.record` and `address.line`. A CSV header is record 1. Quoted newlines can separate a logical record number from its physical line.

| `SourceError.operation` | What to check |
| --- | --- |
| `SourceError.options` | Check the local path or stream name, parser options and positive byte limit before changing a record. |
| `SourceError.open` | Verify that the path resolves from the process working directory and that the file is readable. |
| `SourceError.read` | Inspect the underlying file error. An interrupted read may follow a valid prefix. An application-supplied byte stream keeps its own errors. |
| `SourceError.close` | This operation exists in the type. The current path reader maps stream failures to `open` or `read`. Inspect the Effect cause for a failed finalizer. |

| `RecordError.reason` | Check |
| --- | --- |
| `RecordError.encoding` | The record contains invalid UTF-8. Confirm the source encoding and transcode the bytes before parsing. Check `address` for the record number. |
| `RecordError.syntax` | Check CSV quoting across physical lines or JSON syntax on the indicated line. See [a malformed record](/foldy/docs/csv/#locate-a-malformed-record). |
| `RecordError.shape` | For CSV, compare the number of fields and encoded names with the header. For JSONL, check that each record is an object. |
| `RecordError.schema` | Read `address` and inspect `cause`. On input, compare the raw cells with the [CSV decoder](/foldy/docs/csv/#convert-cells-with-schema). On output, check the [encoder](/foldy/docs/destinations/#define-the-wire-format) against the actual row, including missing fields. |
| `RecordError.size` | Check the size of one record against `maxRecordBytes`. A missing closing quote can make several CSV lines part of one record. |

For `WriteError` check the stage in `operation`. A cleanup error can occur after publication. Inspect the destination before retrying. [Write a file safely](/foldy/docs/destinations.md).

| `WriteError.operation` | What to check |
| --- | --- |
| `WriteError.stage` | Make sure the parent directory exists and the writer can create a temporary directory, inspect the staged file and restrict its permissions. |
| `WriteError.write` | Check the staged file sink, available space and quota. A row encoding failure has its own `RecordError`. |
| `WriteError.publish` | Check directory permissions and support for hard links in create mode or rename in replace mode. A name already taken in create mode gives `Frame.TargetExists`. |
| `WriteError.cleanup` | Verify the destination first. The writer may have committed the file before failing to remove the temporary directory. |

## Acceptance rules

| Error | What to check |
| --- | --- |
| `QualityRejected` | Inspect `report.violations` for each measured value and limit. [Review the rules](/foldy/docs/quality.md) and the input before writing. Only `Quality.enforce` turns a failed report into this error. |

## Statistics and forecasting

Catch `StatsError` and branch on `reason`. When present, `row` is one-based. The column name can be a selected role such as `value`. Check that the optional field is a string before displaying it.

| `StatsError.reason` | First check |
| --- | --- |
| `StatsError.InvalidArgument` | Review options including probability bounds, sample policy, iteration limits and method names. |
| `StatsError.InvalidObservation` | Inspect the selected role. Check its domain, duplicate identifiers and gaps in time keys. |
| `StatsError.InsufficientData` | Count complete rows per group or periods available at the first forecast cutoff. |
| `StatsError.ConstantSample` | Check spread after filtering, including within-group variation or paired differences. |
| `StatsError.SingularDesign` | Look for redundant predictors, duplicate columns, a second intercept or dependent constraints. |
| `StatsError.NoConvergence` | Inspect separation, scaling and model choice before increasing iterations. |
| `StatsError.NumericRange` | Inspect extreme values, units and the representable spacing of future time keys. |
| `StatsError.SelectorFailed` | Inspect the original cause and the callback for the named role. |

A failure reading a saved model can also be a schema error. Check model id, version and bindings against the code that produced the snapshot. See [model lifetimes](/foldy/docs/statistical-models.md).

If the program never starts, inspect [type inference](/foldy/docs/type-inference.md) for missing fields and incompatible overloads, or [Effect requirements](/foldy/docs/effect-and-errors.md) for a missing service.

## API in this code

[`Frame.fromRows`](/foldy/docs/reference/frame/Frame.fromRows.md) · [`Frame.select`](/foldy/docs/reference/frame/Frame.select.md) · [`expr.div`](/foldy/docs/reference/frame/expr.div.md) · [`Frame.ratio`](/foldy/docs/reference/frame/Frame.ratio.md) · [`Frame.check`](/foldy/docs/reference/frame/Frame.check.md) · [`Frame.collect`](/foldy/docs/reference/frame/Frame.collect.md) · [`Frame.local`](/foldy/docs/reference/frame/Frame.local.md)
