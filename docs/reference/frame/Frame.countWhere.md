# Frame.countWhere

`@foldy/frame` · function

Count true predicate results in each group. False and missing results contribute zero.

```ts
import { Frame } from "@foldy/frame"
```

```text
Frame.countWhere($.x.gt(0))
```

Result `Frame.Expr<number, "group">`

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const data = Frame.fromRows([
  { x: 0, y: 1 }, { x: 4, y: 3 }, { x: null, y: 7 },
])
const plan = data.pipe(Frame.summarize($ => ({
  result: Frame.countWhere($.x.gt(0)),
})))

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Expected output

```json
[{"result":1}]
```

## Behavior

For the sample size behind a mean, use `Frame.countWhere($.x.isNotNull())`. An empty global summary gives zero. The predicate runs inside the aggregate, so other aggregates in the same summary still see all rows.

## TypeScript

```ts
(predicate: Expr<Predicate>): Expr<number, "group">
```

### Supporting types

```ts
type Predicate = boolean | null | undefined;
```

### Other import paths

- `import type { countWhere } from "@foldy/frame/adapter"` · `typeof countWhere`

## See also

- [Groups and quantiles](/foldy/docs/aggregation.md)

- [What share of sales came from members?](/foldy/docs/examples/frame/groups.md)
- [Count slow shipments](/foldy/docs/examples/stats/lead-times.md)
- [A booth takes the place of a shelf](/foldy/docs/examples/stats/pilot.md)

[`Frame.summarize`](/foldy/docs/reference/frame/Frame.summarize.md) · [`Frame.count`](/foldy/docs/reference/frame/Frame.count.md) · [`Frame.share`](/foldy/docs/reference/frame/Frame.share.md) · [`Frame.Expr`](/foldy/docs/reference/frame/Frame.Expr.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/agg.ts#L35)
