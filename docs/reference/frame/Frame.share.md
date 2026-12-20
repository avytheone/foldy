# Frame.share

`@foldy/frame` · function

Divide the number of true answers by the number of known answers. The result is a fraction between zero and one.

```ts
import { Frame } from "@foldy/frame"
```

```text
Frame.share($.x.gt(0))
```

Result `Frame.Expr<number | null, "group">`

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const data = Frame.fromRows([
  { x: 0, y: 1 }, { x: 4, y: 3 }, { x: null, y: 7 },
])
const plan = data.pipe(Frame.summarize($ => ({
  result: Frame.share($.x.gt(0)),
})))

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Expected output

```json
[{"result":0.5}]
```

## Behavior

In the example one of two known answers is true. Dividing by `Frame.count()` would answer a different question, one of three rows. An empty or all-missing group yields null. A predicate such as `expr.isNull` always gives a known answer.

## TypeScript

```ts
(predicate: Expr<Predicate>): Expr<Numeric, "group">
```

### Supporting types

```ts
type Predicate = boolean | null | undefined;
```

```ts
type Numeric = number | null;
```

### Other import paths

- `import type { share } from "@foldy/frame/adapter"` · `typeof share`

## See also

- [Groups and quantiles](/foldy/docs/aggregation.md)

- [What share of sales came from members?](/foldy/docs/examples/frame/groups.md)
- [Verify four data sources](/foldy/docs/examples/stats/source-parity.md)

[`Frame.summarize`](/foldy/docs/reference/frame/Frame.summarize.md) · [`Frame.countWhere`](/foldy/docs/reference/frame/Frame.countWhere.md) · [`Frame.ratio`](/foldy/docs/reference/frame/Frame.ratio.md) · [`Frame.Expr`](/foldy/docs/reference/frame/Frame.Expr.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/agg.ts#L47)
