# Frame

`@foldy/frame` · namespace

Тип `Frame<A, E, R>` описывает ленивый запрос. Значение `Frame` объединяет функции построения, проверки и выполнения запроса.

```ts
import { Frame } from "@foldy/frame"
```

```text
const plan: Frame<{ n: number }> = Frame.fromRows([{ n: 1 }])
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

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

Результат

```json
[{"twice":4}]
```

## Поведение

Параметр `A` — строка результата. В `E` входят ошибки источника, в `R` — нужные ему сервисы. По умолчанию оба равны `never`. У пустой и многомиллионной таблицы тип может быть одинаковым. У столбца с `null` и необязательного свойства типы могут отличаться.

Соберите преобразования через `pipe`. При вызове `Frame.collect` добавляются требование исполнителя и возможные ошибки `Frame.Failure`. Сам запрос можно использовать повторно. Для общего снимка нескольких чтений выберите `Frame.withMaterialized`.

## TypeScript

```ts
type Frame<A extends object, E = never, R = never> = Query<A, null, E, R>;
```

[`Frame.fromRows`](/foldy/ru/docs/reference/frame/Frame.fromRows.md) · [`Frame.fromEffect`](/foldy/ru/docs/reference/frame/Frame.fromEffect.md) · [`Frame.fromStream`](/foldy/ru/docs/reference/frame/Frame.fromStream.md) · [`Frame.vary`](/foldy/ru/docs/reference/frame/Frame.vary.md) · [`Frame.field`](/foldy/ru/docs/reference/frame/Frame.field.md) · [`Frame.Field`](/foldy/ru/docs/reference/frame/Frame.Field-type.md) · [`Frame.FieldSelection`](/foldy/ru/docs/reference/frame/Frame.FieldSelection.md) · [`Frame.FieldUpdate`](/foldy/ru/docs/reference/frame/Frame.FieldUpdate.md) · [`Frame.Filter`](/foldy/ru/docs/reference/frame/Frame.Filter.md) · [`Frame.where`](/foldy/ru/docs/reference/frame/Frame.where.md) · [`Frame.requireValues`](/foldy/ru/docs/reference/frame/Frame.requireValues.md) · [`Frame.orderBy`](/foldy/ru/docs/reference/frame/Frame.orderBy.md) · [`Frame.slice`](/foldy/ru/docs/reference/frame/Frame.slice.md) · [`Frame.takeAt`](/foldy/ru/docs/reference/frame/Frame.takeAt.md) · [`Frame.indexBy`](/foldy/ru/docs/reference/frame/Frame.indexBy.md) · [`Frame.dropDuplicates`](/foldy/ru/docs/reference/frame/Frame.dropDuplicates.md) · [`Frame.select`](/foldy/ru/docs/reference/frame/Frame.select.md) · [`Frame.derive`](/foldy/ru/docs/reference/frame/Frame.derive.md) · [`Frame.update`](/foldy/ru/docs/reference/frame/Frame.update.md) · [`Frame.groupBy`](/foldy/ru/docs/reference/frame/Frame.groupBy.md) · [`Frame.summarize`](/foldy/ru/docs/reference/frame/Frame.summarize.md) · [`Frame.window`](/foldy/ru/docs/reference/frame/Frame.window.md) · [`Frame.distinct`](/foldy/ru/docs/reference/frame/Frame.distinct.md) · [`Frame.series`](/foldy/ru/docs/reference/frame/Frame.series.md) · [`Frame.withArithmetic`](/foldy/ru/docs/reference/frame/Frame.withArithmetic.md) · [`Frame.limit`](/foldy/ru/docs/reference/frame/Frame.limit.md) · [`Frame.explain`](/foldy/ru/docs/reference/frame/Frame.explain.md) · [`Frame.Materialized`](/foldy/ru/docs/reference/frame/Frame.Materialized.md) · [`Frame.Row`](/foldy/ru/docs/reference/frame/Frame.Row.md) · [`Frame.Error`](/foldy/ru/docs/reference/frame/Frame.Error.md) · [`Frame.Services`](/foldy/ru/docs/reference/frame/Frame.Services.md) · [`Frame.Transform`](/foldy/ru/docs/reference/frame/Frame.Transform.md) · [`Frame.Grouped`](/foldy/ru/docs/reference/frame/Frame.Grouped.md) · [`Frame.literal`](/foldy/ru/docs/reference/frame/Frame.literal.md) · [`Frame.ifElse`](/foldy/ru/docs/reference/frame/Frame.ifElse.md) · [`Frame.ratio`](/foldy/ru/docs/reference/frame/Frame.ratio.md) · [`Frame.Expr`](/foldy/ru/docs/reference/frame/Frame.Expr.md) · [`Frame.ExprPhase`](/foldy/ru/docs/reference/frame/Frame.ExprPhase.md) · [`Frame.Fields`](/foldy/ru/docs/reference/frame/Frame.Fields.md) · [`Frame.SortKey`](/foldy/ru/docs/reference/frame/Frame.SortKey.md) · [`Frame.count`](/foldy/ru/docs/reference/frame/Frame.count.md) · [`Frame.countWhere`](/foldy/ru/docs/reference/frame/Frame.countWhere.md) · [`Frame.nUnique`](/foldy/ru/docs/reference/frame/Frame.nUnique.md) · [`Frame.share`](/foldy/ru/docs/reference/frame/Frame.share.md) · [`Frame.sum`](/foldy/ru/docs/reference/frame/Frame.sum.md) · [`Frame.mean`](/foldy/ru/docs/reference/frame/Frame.mean.md) · [`Frame.variance`](/foldy/ru/docs/reference/frame/Frame.variance.md) · [`Frame.stdDev`](/foldy/ru/docs/reference/frame/Frame.stdDev.md) · [`Frame.covariance`](/foldy/ru/docs/reference/frame/Frame.covariance.md) · [`Frame.correlation`](/foldy/ru/docs/reference/frame/Frame.correlation.md) · [`Frame.min`](/foldy/ru/docs/reference/frame/Frame.min.md) · [`Frame.max`](/foldy/ru/docs/reference/frame/Frame.max.md) · [`Frame.weightedMean`](/foldy/ru/docs/reference/frame/Frame.weightedMean.md) · [`Frame.QuantileOptions`](/foldy/ru/docs/reference/frame/Frame.QuantileOptions.md) · [`Frame.VarianceOptions`](/foldy/ru/docs/reference/frame/Frame.VarianceOptions.md) · [`Frame.fromValues`](/foldy/ru/docs/reference/frame/Frame.fromValues.md) · [`Frame.quantile`](/foldy/ru/docs/reference/frame/Frame.quantile.md) · [`Frame.Series`](/foldy/ru/docs/reference/frame/Frame.Series-type.md) · [`Frame.join`](/foldy/ru/docs/reference/frame/Frame.join.md) · [`Frame.concat`](/foldy/ru/docs/reference/frame/Frame.concat.md) · [`Frame.diff`](/foldy/ru/docs/reference/frame/Frame.diff.md) · [`Frame.DiffRow`](/foldy/ru/docs/reference/frame/Frame.DiffRow.md) · [`Frame.JoinCardinality`](/foldy/ru/docs/reference/frame/Frame.JoinCardinality.md) · [`Frame.PlanView`](/foldy/ru/docs/reference/frame/Frame.PlanView.md) · [`Frame.PlanNodeView`](/foldy/ru/docs/reference/frame/Frame.PlanNodeView.md) · [`Frame.pivot`](/foldy/ru/docs/reference/frame/Frame.pivot.md) · [`Frame.unpivot`](/foldy/ru/docs/reference/frame/Frame.unpivot.md) · [`Frame.check`](/foldy/ru/docs/reference/frame/Frame.check.md) · [`Frame.collect`](/foldy/ru/docs/reference/frame/Frame.collect.md) · [`Frame.preview`](/foldy/ru/docs/reference/frame/Frame.preview.md) · [`Frame.stream`](/foldy/ru/docs/reference/frame/Frame.stream.md) · [`Frame.run`](/foldy/ru/docs/reference/frame/Frame.run.md) · [`Frame.write`](/foldy/ru/docs/reference/frame/Frame.write.md) · [`Frame.materialize`](/foldy/ru/docs/reference/frame/Frame.materialize.md) · [`Frame.withMaterialized`](/foldy/ru/docs/reference/frame/Frame.withMaterialized.md) · [`Frame.CollectOptions`](/foldy/ru/docs/reference/frame/Frame.CollectOptions.md) · [`Frame.PreviewOptions`](/foldy/ru/docs/reference/frame/Frame.PreviewOptions.md) · [`Frame.fileTarget`](/foldy/ru/docs/reference/frame/Frame.fileTarget.md) · [`Frame.Target`](/foldy/ru/docs/reference/frame/Frame.Target.md) · [`Frame.local`](/foldy/ru/docs/reference/frame/Frame.local.md) · [`Frame.Executor`](/foldy/ru/docs/reference/frame/Frame.Executor.md) · [`Frame.ExecutorService`](/foldy/ru/docs/reference/frame/Frame.ExecutorService.md) · [`Frame.DataViolation`](/foldy/ru/docs/reference/frame/Frame.DataViolation.md) · [`Frame.ExecutionFailed`](/foldy/ru/docs/reference/frame/Frame.ExecutionFailed.md) · [`Frame.ExpiredMaterialization`](/foldy/ru/docs/reference/frame/Frame.ExpiredMaterialization.md) · [`Frame.ExportDenied`](/foldy/ru/docs/reference/frame/Frame.ExportDenied.md) · [`Frame.Failure`](/foldy/ru/docs/reference/frame/Frame.Failure.md) · [`Frame.InvalidPlan`](/foldy/ru/docs/reference/frame/Frame.InvalidPlan.md) · [`Frame.OutputLimitExceeded`](/foldy/ru/docs/reference/frame/Frame.OutputLimitExceeded.md) · [`Frame.TargetExists`](/foldy/ru/docs/reference/frame/Frame.TargetExists.md) · [`Frame.UnsupportedOperation`](/foldy/ru/docs/reference/frame/Frame.UnsupportedOperation.md)

## См. также

- [Как мыслить фреймами](/foldy/ru/docs/thinking-in-frames.md)

[`Frame.fromRows`](/foldy/ru/docs/reference/frame/Frame.fromRows.md) · [`Frame.Row`](/foldy/ru/docs/reference/frame/Frame.Row.md) · [`Frame.where`](/foldy/ru/docs/reference/frame/Frame.where.md) · [`Frame.select`](/foldy/ru/docs/reference/frame/Frame.select.md) · [`Frame.groupBy`](/foldy/ru/docs/reference/frame/Frame.groupBy.md) · [`Frame.collect`](/foldy/ru/docs/reference/frame/Frame.collect.md) · [`Frame.local`](/foldy/ru/docs/reference/frame/Frame.local.md) · [`Query`](/foldy/ru/docs/reference/frame/adapter/Query.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/index.ts#L4)
