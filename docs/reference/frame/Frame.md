# Frame

`@foldy/frame` · namespace

The type `Frame<A, E, R>` describes a lazy query. The value `Frame` groups the functions that build, inspect and execute it.

```ts
import { Frame } from "@foldy/frame"
```

```text
const plan: Frame<{ n: number }> = Frame.fromRows([{ n: 1 }])
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const source: Frame<{ n: number }> = Frame.fromRows([{ n: 2 }])
const plan = source.pipe(Frame.select($ => ({ twice: $.n.mul(2) })))
type Result = Frame.Row<typeof plan>
const expected: Result = { twice: 4 }

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Expected output

```json
[{"twice":4}]
```

## Behavior

`A` is one result row. `E` contains source errors, `R` the services needed by the source. Both default to `never`. An empty table and a table with many rows have the same type. A nullable cell and an optional property can have different types.

Use `pipe` to compose transformations. `Frame.collect` adds executor requirements and possible `Frame.Failure` errors. The query itself can be reused. For a common snapshot across several reads choose `Frame.withMaterialized`.

## TypeScript

```ts
type Frame<A extends object, E = never, R = never> = Query<A, null, E, R>;
```

[`Frame.fromRows`](/foldy/docs/reference/frame/Frame.fromRows.md) · [`Frame.fromEffect`](/foldy/docs/reference/frame/Frame.fromEffect.md) · [`Frame.fromStream`](/foldy/docs/reference/frame/Frame.fromStream.md) · [`Frame.vary`](/foldy/docs/reference/frame/Frame.vary.md) · [`Frame.field`](/foldy/docs/reference/frame/Frame.field.md) · [`Frame.Field`](/foldy/docs/reference/frame/Frame.Field-type.md) · [`Frame.FieldSelection`](/foldy/docs/reference/frame/Frame.FieldSelection.md) · [`Frame.FieldUpdate`](/foldy/docs/reference/frame/Frame.FieldUpdate.md) · [`Frame.Filter`](/foldy/docs/reference/frame/Frame.Filter.md) · [`Frame.where`](/foldy/docs/reference/frame/Frame.where.md) · [`Frame.requireValues`](/foldy/docs/reference/frame/Frame.requireValues.md) · [`Frame.orderBy`](/foldy/docs/reference/frame/Frame.orderBy.md) · [`Frame.slice`](/foldy/docs/reference/frame/Frame.slice.md) · [`Frame.takeAt`](/foldy/docs/reference/frame/Frame.takeAt.md) · [`Frame.indexBy`](/foldy/docs/reference/frame/Frame.indexBy.md) · [`Frame.dropDuplicates`](/foldy/docs/reference/frame/Frame.dropDuplicates.md) · [`Frame.select`](/foldy/docs/reference/frame/Frame.select.md) · [`Frame.derive`](/foldy/docs/reference/frame/Frame.derive.md) · [`Frame.update`](/foldy/docs/reference/frame/Frame.update.md) · [`Frame.groupBy`](/foldy/docs/reference/frame/Frame.groupBy.md) · [`Frame.summarize`](/foldy/docs/reference/frame/Frame.summarize.md) · [`Frame.window`](/foldy/docs/reference/frame/Frame.window.md) · [`Frame.distinct`](/foldy/docs/reference/frame/Frame.distinct.md) · [`Frame.series`](/foldy/docs/reference/frame/Frame.series.md) · [`Frame.withArithmetic`](/foldy/docs/reference/frame/Frame.withArithmetic.md) · [`Frame.limit`](/foldy/docs/reference/frame/Frame.limit.md) · [`Frame.explain`](/foldy/docs/reference/frame/Frame.explain.md) · [`Frame.Materialized`](/foldy/docs/reference/frame/Frame.Materialized.md) · [`Frame.Row`](/foldy/docs/reference/frame/Frame.Row.md) · [`Frame.Error`](/foldy/docs/reference/frame/Frame.Error.md) · [`Frame.Services`](/foldy/docs/reference/frame/Frame.Services.md) · [`Frame.Transform`](/foldy/docs/reference/frame/Frame.Transform.md) · [`Frame.Grouped`](/foldy/docs/reference/frame/Frame.Grouped.md) · [`Frame.literal`](/foldy/docs/reference/frame/Frame.literal.md) · [`Frame.ifElse`](/foldy/docs/reference/frame/Frame.ifElse.md) · [`Frame.ratio`](/foldy/docs/reference/frame/Frame.ratio.md) · [`Frame.Expr`](/foldy/docs/reference/frame/Frame.Expr.md) · [`Frame.ExprPhase`](/foldy/docs/reference/frame/Frame.ExprPhase.md) · [`Frame.Fields`](/foldy/docs/reference/frame/Frame.Fields.md) · [`Frame.SortKey`](/foldy/docs/reference/frame/Frame.SortKey.md) · [`Frame.count`](/foldy/docs/reference/frame/Frame.count.md) · [`Frame.countWhere`](/foldy/docs/reference/frame/Frame.countWhere.md) · [`Frame.nUnique`](/foldy/docs/reference/frame/Frame.nUnique.md) · [`Frame.share`](/foldy/docs/reference/frame/Frame.share.md) · [`Frame.sum`](/foldy/docs/reference/frame/Frame.sum.md) · [`Frame.mean`](/foldy/docs/reference/frame/Frame.mean.md) · [`Frame.variance`](/foldy/docs/reference/frame/Frame.variance.md) · [`Frame.stdDev`](/foldy/docs/reference/frame/Frame.stdDev.md) · [`Frame.covariance`](/foldy/docs/reference/frame/Frame.covariance.md) · [`Frame.correlation`](/foldy/docs/reference/frame/Frame.correlation.md) · [`Frame.min`](/foldy/docs/reference/frame/Frame.min.md) · [`Frame.max`](/foldy/docs/reference/frame/Frame.max.md) · [`Frame.weightedMean`](/foldy/docs/reference/frame/Frame.weightedMean.md) · [`Frame.QuantileOptions`](/foldy/docs/reference/frame/Frame.QuantileOptions.md) · [`Frame.VarianceOptions`](/foldy/docs/reference/frame/Frame.VarianceOptions.md) · [`Frame.fromValues`](/foldy/docs/reference/frame/Frame.fromValues.md) · [`Frame.quantile`](/foldy/docs/reference/frame/Frame.quantile.md) · [`Frame.Series`](/foldy/docs/reference/frame/Frame.Series-type.md) · [`Frame.join`](/foldy/docs/reference/frame/Frame.join.md) · [`Frame.concat`](/foldy/docs/reference/frame/Frame.concat.md) · [`Frame.diff`](/foldy/docs/reference/frame/Frame.diff.md) · [`Frame.DiffRow`](/foldy/docs/reference/frame/Frame.DiffRow.md) · [`Frame.JoinCardinality`](/foldy/docs/reference/frame/Frame.JoinCardinality.md) · [`Frame.PlanView`](/foldy/docs/reference/frame/Frame.PlanView.md) · [`Frame.PlanNodeView`](/foldy/docs/reference/frame/Frame.PlanNodeView.md) · [`Frame.pivot`](/foldy/docs/reference/frame/Frame.pivot.md) · [`Frame.unpivot`](/foldy/docs/reference/frame/Frame.unpivot.md) · [`Frame.check`](/foldy/docs/reference/frame/Frame.check.md) · [`Frame.collect`](/foldy/docs/reference/frame/Frame.collect.md) · [`Frame.preview`](/foldy/docs/reference/frame/Frame.preview.md) · [`Frame.stream`](/foldy/docs/reference/frame/Frame.stream.md) · [`Frame.run`](/foldy/docs/reference/frame/Frame.run.md) · [`Frame.write`](/foldy/docs/reference/frame/Frame.write.md) · [`Frame.materialize`](/foldy/docs/reference/frame/Frame.materialize.md) · [`Frame.withMaterialized`](/foldy/docs/reference/frame/Frame.withMaterialized.md) · [`Frame.CollectOptions`](/foldy/docs/reference/frame/Frame.CollectOptions.md) · [`Frame.PreviewOptions`](/foldy/docs/reference/frame/Frame.PreviewOptions.md) · [`Frame.fileTarget`](/foldy/docs/reference/frame/Frame.fileTarget.md) · [`Frame.Target`](/foldy/docs/reference/frame/Frame.Target.md) · [`Frame.local`](/foldy/docs/reference/frame/Frame.local.md) · [`Frame.Executor`](/foldy/docs/reference/frame/Frame.Executor.md) · [`Frame.ExecutorService`](/foldy/docs/reference/frame/Frame.ExecutorService.md) · [`Frame.DataViolation`](/foldy/docs/reference/frame/Frame.DataViolation.md) · [`Frame.ExecutionFailed`](/foldy/docs/reference/frame/Frame.ExecutionFailed.md) · [`Frame.ExpiredMaterialization`](/foldy/docs/reference/frame/Frame.ExpiredMaterialization.md) · [`Frame.ExportDenied`](/foldy/docs/reference/frame/Frame.ExportDenied.md) · [`Frame.Failure`](/foldy/docs/reference/frame/Frame.Failure.md) · [`Frame.InvalidPlan`](/foldy/docs/reference/frame/Frame.InvalidPlan.md) · [`Frame.OutputLimitExceeded`](/foldy/docs/reference/frame/Frame.OutputLimitExceeded.md) · [`Frame.TargetExists`](/foldy/docs/reference/frame/Frame.TargetExists.md) · [`Frame.UnsupportedOperation`](/foldy/docs/reference/frame/Frame.UnsupportedOperation.md)

## See also

- [Thinking in Frames](/foldy/docs/thinking-in-frames.md)

[`Frame.fromRows`](/foldy/docs/reference/frame/Frame.fromRows.md) · [`Frame.Row`](/foldy/docs/reference/frame/Frame.Row.md) · [`Frame.where`](/foldy/docs/reference/frame/Frame.where.md) · [`Frame.select`](/foldy/docs/reference/frame/Frame.select.md) · [`Frame.groupBy`](/foldy/docs/reference/frame/Frame.groupBy.md) · [`Frame.collect`](/foldy/docs/reference/frame/Frame.collect.md) · [`Frame.local`](/foldy/docs/reference/frame/Frame.local.md) · [`Query`](/foldy/docs/reference/frame/adapter/Query.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/index.ts#L4)
