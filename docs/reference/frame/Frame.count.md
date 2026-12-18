# Frame.count

`@foldy/frame` · function

Count every row, including those with no known values. A global count of an empty table is zero.

```ts
import { Frame } from "@foldy/frame"
```

```text
Frame.count()
```

Result `Frame.Expr<number, "group">`

## Runnable example

[Set up the workspace](/foldy/docs/start.md). Save as `main.ts` at the root and run `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const data = Frame.fromRows([
  { x: 0, y: 1 }, { x: 4, y: 3 }, { x: null, y: 7 },
])
const plan = data.pipe(Frame.summarize($ => ({
  result: Frame.count(),
})))

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Expected output

```json
[{"result":3}]
```

## Behavior

Count after a join if you want pairs. To count the original keys, use `Frame.nUnique`. A grouped count only includes keys that occur.

## TypeScript

```ts
(): Expr<number, "group">
```

### Other import paths

- `import type { count } from "@foldy/frame/adapter"` · `typeof count`

## See also

- [Groups and quantiles](/foldy/docs/aggregation.md)

- [What share of sales came from members?](/foldy/docs/examples/frame/groups.md)
- [Plan a Parquet report](/foldy/docs/examples/io/parquet.md)
- [Check the forecast on later shifts](/foldy/docs/examples/stats/holdout.md)

[`Frame.summarize`](/foldy/docs/reference/frame/Frame.summarize.md) · [`Frame.countWhere`](/foldy/docs/reference/frame/Frame.countWhere.md) · [`Frame.nUnique`](/foldy/docs/reference/frame/Frame.nUnique.md) · [`Frame.Expr`](/foldy/docs/reference/frame/Frame.Expr.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/agg.ts#L30)
