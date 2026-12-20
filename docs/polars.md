# Polars and Parquet

**Polars** is a query engine that can read columnar files, filter and group the data before returning it to your program. It is most useful when the input is large and the answer fits in a small table.

**Where a query runs**. A million log entries cover 12 hosts. You need one count per host.

- Collect before grouping → 1,000,000 rows. All records cross into JavaScript before the count starts.
- Group in Polars → 12 result rows. Polars reads the data and groups it. Only the counts need to cross into JavaScript.

Suppose an archive contains one receipt per row. Only the title and quantity matter for the report. Ask Polars to read those columns and return one total per title.

## Run a real archive query

To try the single-file program below, install the packages in your ESM project. You need a native `nodejs-polars` binary for your platform.

```sh
npm install --save-exact effect@4.2.1 @foldy/frame@0.1.0 @foldy/io@0.1.0 @foldy/polars@0.1.0 nodejs-polars@0.26.2
```

For the two [repository examples](/foldy/docs/start/#run-repository-examples), run these commands from the cloned repository.

```sh
bun packages/polars/examples/parquet-report.ts
bun packages/polars/examples/write-parquet.ts
```

[The first program](/foldy/docs/examples/polars/parquet-report.md) creates a temporary file with a text title, Float64 units and a receipt number. Both the local and native reports produce Relay × 3 and Orbit × 2. [The second program](/foldy/docs/examples/polars/write-parquet.md) writes a new Parquet file and verifies it with a separate read.

The program below creates and removes its own temporary file. Only the fixture needs `pl.DataFrame`. For an existing file pass its path to `read`.

```ts
import { mkdtemp, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Parquet } from "@foldy/io"
import { Polars } from "@foldy/polars"
import pl from "nodejs-polars"

type Sale = { title: string; units: number }

export const totals = (path: string) =>
  Parquet.scan<Sale>(path, { title: true, units: true }).pipe(
    Frame.where($ => $.units.gt(0)),
    Frame.groupBy($ => ({ title: $.title })),
    Frame.summarize($ => ({ sold: Frame.sum($.units) })),
    Frame.orderBy($ => [$.sold.desc(), $.title.asc()]),
  )

export const read = (path: string) => totals(path).pipe(
  Frame.collect({ maxRows: 100 }),
  Effect.provide(Polars.layerReadOnly),
)

const folder = await mkdtemp(join(tmpdir(), "foldy-"))
try {
  const path = join(folder, "sales.parquet")
  pl.DataFrame({
    title: ["Relay", "Orbit", "Relay", "Mono"],
    units: [2, 2, 1, 0],
  }).withColumns(pl.col("units").cast(pl.Float64)).writeParquet(path)
  console.log(JSON.stringify(await Effect.runPromise(read(path))))
} finally {
  await rm(folder, { recursive: true })
}
```

```json
[{"title":"Relay","sold":3},{"title":"Orbit","sold":2}]
```

Declare Parquet sources and targets with [`@foldy/io`](/foldy/docs/parquet.md). To migrate, replace `Polars.scanParquet` with `Parquet.scan` and `Polars.sinkParquet` with `Parquet.target`. The arguments stay the same. `Frame.explain` reports the source as `file.parquet`.

`Parquet.scan` describes a **trusted local file**. Supply the actual field types, nullability and ranges. There is no per-row Effect Schema decoding. Use a filesystem path. Empty strings, NUL, malformed Unicode and URI forms such as `s3://`, `file://` and `https://` are invalid. A missing physical column is a read error.

## Select the executor

| Layer | What it provides |
| --- | --- |
| `Polars.layerReadOnly` | Collect or preview. Native writes fail with `ExportDenied` before opening the input. |
| `Polars.layer` | Also native writes through the standard [FileWriter](/foldy/docs/destinations.md). |
| `Polars.layerWithoutDependencies` | Supply your own `FileWriter` via `Layer.provide`. The driver needs access to its staging path. |

The native driver loads when the layer is built. Polars opens its own input, independently of the writer’s filesystem. To export, run `totals(path).pipe(Frame.write(Parquet.target(output)), Effect.provide(Polars.layer))`. The default creates a file and rejects collisions. Pass `{ mode: "replace" }` to `Parquet.target` to replace one.

## Check what transfers

`Frame.explain` and `Frame.check` never open the input. Check validates the plan and declared columns. During execution, the driver probes physical types and may run extra queries for validation. A driver failure carries the original `cause` in `ExecutionFailed`. Unsupported plans fail explicitly, without switching executors.

| Area | Support |
| --- | --- |
| Rows | Filters, membership, `requireValues`, ordering, limits, slices, `takeAt` and `Frame.indexBy(…).loc(…)`. Sort with a unique tie-breaker before positional access. |
| Columns | `select`, `derive`, compatible branches of `Frame.ifElse`, `fillNull` and `asString`. A null condition takes the fallback branch. |
| Struct fields | Read paths such as `$.offer.price` or [`price.read($.offer)`](/foldy/docs/optics.md). A null parent gives null. Physical paths are resolved at execution. Project a leaf before updating it as a top-level column. |
| Arithmetic | `add`, `sub` and `mul` accept expressions. For `div` in an ordinary projection, use a nonzero numeric literal. `Frame.ratio` accepts a variable divisor in rows and summaries and returns `null` on zero. |
| Preparation | `Text.trim`, `Text.upper`, `Text.lower` and `Num.abs` use native expressions. Absolute value widens supported numbers before taking the magnitude. Int64 and UInt64 are rejected. |
| Dates | `Time.parseDate` and `Time.parseInstant` require `{ onInvalid: "null" }`. Strict parsing gives `UnsupportedOperation`. Apply `Time.localDate` in a row projection, including after a summary. |
| Transformations | `sqrt`, `log` and `exp` on numeric row expressions. To transform a summary, add a subsequent projection. |
| Groups | `count`, `countWhere`, `nUnique`, `share`, `min`, `max`, `sum`, `mean`, `variance`, `stdDev`, `covariance` and `correlation` with or without `groupBy`. |
| Ordered windows | `lag` and `lead` with positive offsets, `forwardFill`, `backwardFill` and `rowNumber`. The result retains input order. |
| Multiple inputs | `concat` and `inner`, `left`, `semi` or `anti` joins on Parquet queries, plus `distinct` and `dropDuplicates`. |
| Local only | Arrays, streams, `Frame.run`, snapshots, whole-partition window maxima, pivot, unpivot, diff, quantiles, weighted means, exact fractions and histogram aggregation. |

`preview` bounds the output. `collect({ maxRows })` fails on overflow. Neither bounds the cost of sorting or validating a join. Interrupting a wait during preparation can prevent the final query from starting. A native call already sent to the driver may finish.

[Ordered windows](/foldy/docs/window.md) use a stable native sort and restore input positions after partitioned operations. Both windows and `Frame.orderBy` compare text in JavaScript UTF-16 order using native sort keys. The original strings stay intact. Sorting can buffer all input, even for a short preview. For a window operand that uses `Time.localDate`, `sqrt`, `log` or `exp`, compute the field in a preceding `Frame.derive` if it should be checked on every row. Inside the operand Polars cannot guarantee that validation visits only the cells used, so it returns `UnsupportedOperation`.

[Time and text expressions](/foldy/docs/expressions.md) stay in the native plan. The parser checks the full spelling and verifies the calendar day before applying the offset. Local day conversion adds a native range check that can read the input again. Only a count and a flag from that check cross into JavaScript. Unicode and zone databases can differ by version. The tests cover whitespace including U+FEFF, Cyrillic, German sharp S, Greek sigma, leap days, offsets and midnight in Moscow.

## Fit and score a model

[Statistics](/foldy/docs/stats.md) uses the same executor. Calling `fit` on a [model declaration](/foldy/docs/models.md) collects selected columns in memory, as does frame-based `Stats.bootstrapMean`. Filter first and provide `maxRows`. For repeatable resampling, order by a stable key.

`model.predict` and `model.project` compile into native row expressions with checks for missing or nonfinite bindings and results. Choose a fresh output name and use numeric columns up to 32-bit integers or Float32/64. A model fitted locally can score a compatible Parquet scan. Read the local diagnostic frame from `Stats.olsInfluence` with `Frame.local`.

[Second moments](/foldy/docs/aggregation.md) use the same accumulator on value batches as the local executor. At least one expression must depend on a row. A missing member of a pair drops both values. Literal-only summaries and 64-bit integer inputs to these operations are unsupported.

## Preserve 64-bit identifiers

The binding can round adjacent signed `Int64` values to the same JavaScript number. `collect` and `preview` reject signed `Int64` in final columns, even nested inside a list, array or struct, and even with zero output rows. Scalar `UInt64` is returned as `bigint`. Use bigint labels for membership and indexed lookup on either type.

Select safe fields or apply `$.id.asString()` for an exact decimal string. A native Parquet-to-Parquet write can retain signed IDs. `Frame.dropDuplicates` can compare a native 64-bit key before you project it away. Never promise a `number` to TypeScript for a signed 64-bit ID.

## Understand joins and numeric limits

- Multi-input `concat`, `distinct` and joins support scalar strings, booleans, Float32/64, integers up to 32 bits, UInt64 and null. Signed Int64 and nested fields are unsupported in these comparisons. `distinct` checks only selected fields. Inner and left joins check every column. Semi and anti check only keys. A single-input `concat` passes its input through.
- Compatible mixed numeric keys and columns widen to Float64. UInt64 combines only with UInt64 or null. No implicit number-to-string conversion occurs. Physical type conflicts can surface at execution even after a successful check.
- Semi and anti use a native existence check, keeping left rows in input order without any right payloads. Extra right matches add no rows. Temporary widened keys preserve the original left widths in Parquet. The usual restrictions on JavaScript output still apply.
- [Join cardinality](/foldy/docs/combine.md) is enforced before output, including a zero limit. Matches follow left then right input order. Null keys never match. For distinct and join key equality, NaN matches NaN and signed zeros match. In ordinary predicates, comparisons with NaN are false. NaN sort keys fail with `DataViolation`.
- `Frame.sum` and `Frame.mean` skip nulls and require finite numbers. They accumulate binary units and round after the calculation. Value batches can cross into JavaScript for accumulation even when a native write avoids constructing result row objects. Known Int64 inputs are unsupported here. UInt64 is a bigint and fails numeric validation. Minima and maxima accept infinities but reject NaN.

For repeatable checks, use stable input types and explicit ordering. Arbitrary Unicode ordering and floating-point calculations may differ between engines. [Compare one report on four sources](/foldy/docs/source-parity.md).

[Compare results across four sources](/foldy/docs/source-parity.md)

## API in this code

[`Parquet.scan`](/foldy/docs/reference/io/Parquet.scan.md) · [`Frame.where`](/foldy/docs/reference/frame/Frame.where.md) · [`expr.gt`](/foldy/docs/reference/frame/expr.gt.md) · [`Frame.groupBy`](/foldy/docs/reference/frame/Frame.groupBy.md) · [`Frame.summarize`](/foldy/docs/reference/frame/Frame.summarize.md) · [`Frame.sum`](/foldy/docs/reference/frame/Frame.sum.md) · [`Frame.orderBy`](/foldy/docs/reference/frame/Frame.orderBy.md) · [`expr.desc`](/foldy/docs/reference/frame/expr.desc.md) · [`expr.asc`](/foldy/docs/reference/frame/expr.asc.md) · [`Frame.collect`](/foldy/docs/reference/frame/Frame.collect.md) · [`Polars.layerReadOnly`](/foldy/docs/reference/polars/Polars.layerReadOnly.md)
