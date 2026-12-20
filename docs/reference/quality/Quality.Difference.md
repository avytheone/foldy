# Quality.Difference

`@foldy/quality` · type

Signed changes in counts and fractions. A positive change in missing rate means more missing cells per row.

```ts
import type { Quality } from "@foldy/quality"
```

`Quality.Difference`

## TypeScript

```ts
interface Difference<K extends string = string> {
    readonly _tag: "Difference";
    readonly rateUnit: "fraction";
    readonly rows: number;
    readonly columns: Readonly<Record<K, ColumnProfile>>;
}
```

- [`Quality.Difference._tag`](/foldy/docs/reference/quality/Quality.Difference/#member-_tag) — Narrow to `Difference` before accessing the changes.
- [`Quality.Difference.rateUnit`](/foldy/docs/reference/quality/Quality.Difference/#member-rateUnit) — A fraction. A change of 0.2 is an increase of 20 percentage points.
- [`Quality.Difference.rows`](/foldy/docs/reference/quality/Quality.Difference/#member-rows) — Later row count minus earlier row count. A loss is negative.
- [`Quality.Difference.columns`](/foldy/docs/reference/quality/Quality.Difference/#member-columns) — Signed after-minus-before changes for each measure. A rate change is `null` when either profile has no rows.

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Quality } from "@foldy/quality"

const rows = Frame.fromRows([{ code: "A" }, { code: null }])
const measure = Quality.profile("code")
const run = Effect.gen(function*() {
  const before = yield* rows.pipe(measure)
  const after = yield* rows.pipe(Frame.requireValues("code"), measure)
  const change: Quality.Difference<"code"> | Quality.IncompatibleProfiles = Quality.diff(before, after)
  if (change._tag === "IncompatibleProfiles") return change.reason
  return { rows: change.rows, rate: change.columns.code.missingRate, unit: change.rateUnit }
})
console.log(JSON.stringify(await Effect.runPromise(run.pipe(Effect.provide(Frame.local)))))
```

Expected output

```json
{"rows":-1,"rate":-0.5,"unit":"fraction"}
```

## See also

- [Data quality before loading a batch](/foldy/docs/quality.md)

[`Quality.diff`](/foldy/docs/reference/quality/Quality.diff.md) · [`Quality.ColumnProfile`](/foldy/docs/reference/quality/Quality.ColumnProfile.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/quality/src/diff.ts#L3)
