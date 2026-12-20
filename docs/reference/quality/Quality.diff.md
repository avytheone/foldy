# Quality.diff

`@foldy/quality` · function

Subtract earlier measures from later ones by name. No query runs and no row identities are inferred.

```ts
import { Quality } from "@foldy/quality"
```

```text
Quality.diff(before, after)
```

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

## Behavior

The names, missing policy and scope must match. Field order can change. A change in the distinct count cannot tell you which keys collided. Group by the cleaned key and join back to stable row IDs.

## TypeScript

```ts
<K extends string>(before: Profile<K>, after: Profile): Difference<K> | IncompatibleProfiles
```

## See also

- [Data quality before loading a batch](/foldy/docs/quality.md)

- [Should the catalog be loaded?](/foldy/docs/examples/quality/catalog.md)

[`Quality.Difference`](/foldy/docs/reference/quality/Quality.Difference.md) · [`Quality.IncompatibleProfiles`](/foldy/docs/reference/quality/Quality.IncompatibleProfiles.md) · [`Frame.withMaterialized`](/foldy/docs/reference/frame/Frame.withMaterialized.md) · [`Frame.groupBy`](/foldy/docs/reference/frame/Frame.groupBy.md) · [`Quality.Profile`](/foldy/docs/reference/quality/Quality.Profile-type.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/quality/src/diff.ts#L18)
