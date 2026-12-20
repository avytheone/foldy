# Writing an adapter

An **adapter** connects an external system to Foldy. If the system can supply rows, start with a source. If it can run a query plan itself, an **executor** can move work closer to the data and return a smaller result.

**Adapters and executors**. A new service stores job durations. What can it run for you?

- List jobs → Source. Read rows into Foldy and compute the mean locally. No new query engine is needed.
- Run aggregations → Executor. An executor can translate supported plan steps and bring back a single result.

A till SDK returns an array. A shipping client consumes rows. A database can run the entire query. These integrations need different entry points.

## Choose the smallest contract

| What the library owns | Use |
| --- | --- |
| One read returning an array | `Frame.fromEffect` with a row schema for untrusted input |
| A sequence of records | `Frame.fromStream` and an Effect stream scoped to the subscription |
| CSV or JSONL bytes | `Source.csv` or `Source.jsonl` with `{ name, bytes }` |
| A consumer of records | `Frame.run` with a `Sink` from `effect` |
| Query execution | `Frame.Executor` plus the types in `@foldy/frame/adapter` |

Use `Effect.tryPromise` to suspend a promise-producing read and map failures into your application’s error type. Construct a client in a layer. Open a cursor per subscription and close it on completion, failure and interruption. [The byte example](/foldy/docs/examples/io/bytes.md) works entirely without a path.

For named operations, `@foldy/frame/adapter` exports `ColumnSchemas` for the map of required fields and `RequiredColumns<C>` for their decoded row type. These are the types behind `Frame.Filter` and [model declarations](/foldy/docs/models.md). Decode raw data at the source.

If your library re-exports the whole API, use `export { Frame } from "@foldy/frame"`. For a constant alias, write `export const table: typeof Frame = Frame`. Without the annotation, TypeScript can fail to emit a portable `.d.ts` for the module namespace. Inferred declarations for individual queries can refer to types from `@foldy/frame/adapter`.

## Decorate an executor

Here is a layer that records how many rows `collect` and `preview` hand to the application. It needs an existing `Frame.Executor` during construction.

After [setup](/foldy/docs/start.md), save the program in the workspace root and run `bun count-rows.ts`.

```ts
import { Effect, Layer, Ref } from "effect"
import { Frame } from "@foldy/frame"

const measured = (count: Ref.Ref<number>) => Layer.effect(
  Frame.Executor,
  Frame.Executor.useSync(base => Frame.Executor.of({
    ...base,
    execute: (plan, output) => base.execute(plan, output).pipe(
      Effect.tap(rows => Ref.update(count, n => n + rows.length)),
    ),
  })),
)

const program = Effect.gen(function*() {
  const count = yield* Ref.make(0)
  const live = measured(count).pipe(Layer.provide(Frame.local))
  const plan = Frame.fromRows([{ title: "Relay" }])
  yield* Frame.collect(plan).pipe(Effect.provide(live))
  return yield* Ref.get(count)
})
console.log(await Effect.runPromise(program))
```

The result is `1`. The spread keeps the other operations intact. [Compare the two layers](/foldy/docs/examples/frame/executors.md) on one plan. When tracing is enabled, operations also open named spans such as `Frame.collect`, `Frame.stream`, `Frame.run` and `FileWriter.publish` without attaching data rows or file paths.

## Implement a backend

For [Parquet](/foldy/docs/parquet.md), reuse the contract from `@foldy/io/files`. Match `source.kind` against `parquetKind` and validate `source.location` with `isLocalFilePath`. Open a single literal file without glob expansion or partition columns inferred from directories. Return only the declared columns in `source.columns` order.

1. Declare your own source through `external<Row>({ kind, location, columns })` from `@foldy/frame/adapter`. Only use `decodedStream` for rows your adapter has already decoded. The schema AST there describes fields.
2. Implement `check` and `execute` against `Plan<E, R>` and `Output`. Use `Frame.PlanView` only for display. Validate capabilities before reads and enforce collection limits at the result boundary. Keep `E` and `R` on the run.
3. `Frame.Executor.make({ check, execute })` supplies explicit `UnsupportedOperation` failures for omitted `stream`, `quantile`, `materialize` and `write`. `Frame.Executor.of` requires the complete service. Capture dependencies such as a driver or writer in `Layer.effect`.
4. Distinguish an unavailable operation from a forbidden export. An [archive policy](/foldy/docs/examples/frame/executor-errors.md) can permit a quantile and return `ExportDenied` for raw rows. A native `write` must keep data inside the engine.

For [text, numbers and dates](/foldy/docs/expressions.md), inspect the `Unary` and `Time` variants of `ScalarNode`. Both carry a child expression in `value`. Compile it in the current scope and phase. `validateTime` from `@foldy/frame/adapter` checks options without reading data. Its pattern validates the timestamp syntax. Check calendar validity separately and reject a strict mode your engine cannot honor.

For a [join](/foldy/docs/join-tables.md) call `validateJoin(options, leftNames, rightNames)`. For `semi` and `anti` return the left columns alone and validate both inputs even if one contributes no output fields. Check cardinality on complete keys, including unmatched ones. Keep a left occurrence once if its key exists for `semi`, or if it has no match for `anti`. Never match an incomplete key. Preserve the left order.

For an [ordered window](/foldy/docs/window.md) call `validateWindowNode(node, operation.owner)` on every window leaf. Check the mode separately. `rowNumber` has no child, `lag` and `lead` include a positive row offset, and the other operations have a `value`. Compile each operand in the input row scope. Keep ties stable, missing sort keys last and each occurrence in its input position, even when two rows reference the same object.

A [quality profile](/foldy/docs/quality.md) uses an ordinary global summary. Support `Frame.count`, `Frame.countWhere` and `Frame.nUnique` and return one aggregate row even for an empty source.

Test an empty input, a late failure, early cancellation, repeated reads and the exact boundary of `maxRows`. Compare supported queries with `Frame.local` on shared fixtures. See [Polars](/foldy/docs/polars.md) and [the four-source test case](/foldy/docs/source-parity.md).

[Choose where to extend Foldy](/foldy/docs/extensions.md) · [Inspect and validate a plan](/foldy/docs/execution-model.md)

## API in this code

[`Frame.Executor`](/foldy/docs/reference/frame/Frame.Executor.md) · [`Frame.Executor.of`](/foldy/docs/reference/frame/Frame.Executor.of.md) · [`Frame.local`](/foldy/docs/reference/frame/Frame.local.md) · [`Frame.fromRows`](/foldy/docs/reference/frame/Frame.fromRows.md) · [`Frame.collect`](/foldy/docs/reference/frame/Frame.collect.md)
