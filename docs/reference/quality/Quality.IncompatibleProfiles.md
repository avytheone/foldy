# Quality.IncompatibleProfiles

`@foldy/quality` · type

A mismatch in measurement metadata. Inspect the reason and both settings before interpreting any changes.

```ts
import type { Quality } from "@foldy/quality"
```

`Quality.IncompatibleProfiles`

## TypeScript

```ts
interface IncompatibleProfiles {
    readonly _tag: "IncompatibleProfiles";
    readonly reason: "columns" | "missingPolicy" | "scope";
    readonly before: string | readonly string[];
    readonly after: string | readonly string[];
}
```

- [`Quality.IncompatibleProfiles._tag`](/foldy/docs/reference/quality/Quality.IncompatibleProfiles/#member-_tag) — The comparison failed its compatibility check.
- [`Quality.IncompatibleProfiles.reason`](/foldy/docs/reference/quality/Quality.IncompatibleProfiles/#member-reason) — First mismatch in scope, missing policy or set of measured names.
- [`Quality.IncompatibleProfiles.before`](/foldy/docs/reference/quality/Quality.IncompatibleProfiles/#member-before) — Earlier setting or list of names.
- [`Quality.IncompatibleProfiles.after`](/foldy/docs/reference/quality/Quality.IncompatibleProfiles/#member-after) — Later setting or list of names.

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

[`Quality.diff`](/foldy/docs/reference/quality/Quality.diff.md) · [`Quality.Profile`](/foldy/docs/reference/quality/Quality.Profile-type.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/quality/src/diff.ts#L10)
