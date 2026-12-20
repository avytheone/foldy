# Handle missing values

A missing measurement and a measured zero both appear in a batch of request times. Count what you received, compare two possible means and produce a table with guaranteed numeric values. Save as `missing.ts` after [setup](/foldy/docs/start.md) and run `bun missing.ts`.

For observations in time order, [compare forward and backward fill](/foldy/docs/window.md). The direction determines which observations are available to fill each gap.

## Measure the effect of filling gaps

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const readings: { id: number, ms?: number | null | undefined }[] = [
  { id: 1, ms: 0 }, { id: 2, ms: 10 }, { id: 3, ms: null },
  { id: 4, ms: undefined }, { id: 5 },
]
const all = Frame.fromRows(readings)
const audit = all.pipe(Frame.summarize($ => ({
  total: Frame.count(),
  missing: Frame.countWhere($.ms.isNull()),
  measuredMean: Frame.mean($.ms),
  filledMean: Frame.mean($.ms.fillNull(0)),
})))
const clean = all.pipe(Frame.requireValues("ms"))
const read = Effect.all({ audit: Frame.collect(audit), clean: Frame.collect(clean) })
console.log(JSON.stringify(await Effect.runPromise(read.pipe(Effect.provide(Frame.local)))))
```

```json
{
  "audit":[{"total":5,"missing":3,"measuredMean":5,"filledMean":2}],
  "clean":[{"id":1,"ms":0},{"id":2,"ms":10}]
}
```

Zero belongs in the sample. The measured mean is `(0 + 10) / 2`. Filling the missing values with zero changes the denominator to five. That would be reasonable for “number of retries” if the producer omits a count only when no retry occurred. For a failed timing probe it invents three instantaneous responses.

## Choose a rule at the right step

- **Report a gap.** `expr.isNull` matches `null`, explicit `undefined` and an absent field. Use `Frame.where($ => $.ms.isNull())` to inspect IDs 3, 4 and 5. JSON omits properties set to `undefined`. Inspect the original record to tell an omitted property from an explicit value.
- **Remove a gap.** `Frame.requireValues("ms")` drops those rows and narrows `Frame.Row<typeof clean>` so `ms` is a required `number`. A filter with `.isNotNull()` keeps the same records but preserves the original type.
- **Replace a gap.** `expr.fillNull` belongs inside a projection or calculation. To keep evidence of the original gap, derive a second field with `$.ms.isNull()` in the same step.

`NaN` and infinities are present values. If you require finite times, [decode the input](/foldy/docs/validate-input.md) with `Schema.Finite` for numbers or `Schema.fromJsonString(Schema.Finite)` for text containing a JSON number. In the pinned Effect version `Schema.FiniteFromString` converts both `""` and `" "` to zero. An empty CSV cell starts as text. Define how the [CSV schema](/foldy/docs/csv/#read-and-write-missing-numbers) should interpret it.

To check several columns together, [measure missing rates and repeats](/foldy/docs/quality.md) with `Quality.profile`. You can apply different rules to the same profile without rereading the data.

With no measured values the global mean is `null`. A [grouped report](/foldy/docs/group-report.md) can retain a service with zero measurements. Dropping every missing row before grouping can erase it.

## API in this code

[`Frame.fromRows`](/foldy/docs/reference/frame/Frame.fromRows.md) · [`Frame.summarize`](/foldy/docs/reference/frame/Frame.summarize.md) · [`Frame.count`](/foldy/docs/reference/frame/Frame.count.md) · [`Frame.countWhere`](/foldy/docs/reference/frame/Frame.countWhere.md) · [`expr.isNull`](/foldy/docs/reference/frame/expr.isNull.md) · [`Frame.mean`](/foldy/docs/reference/frame/Frame.mean.md) · [`expr.fillNull`](/foldy/docs/reference/frame/expr.fillNull.md) · [`Frame.requireValues`](/foldy/docs/reference/frame/Frame.requireValues.md) · [`Frame.collect`](/foldy/docs/reference/frame/Frame.collect.md) · [`Frame.local`](/foldy/docs/reference/frame/Frame.local.md)
