# Frame.ExprPhase

`@foldy/frame` · type

The distinction between computing once per row and once per group. It prevents a bare row expression from leaking into an aggregate projection.

```ts
import type { Frame } from "@foldy/frame"
```

`Frame.ExprPhase`

## TypeScript

```ts
type ExprPhase = "row" | "group";
```

### Other import paths

- `import type { ExprPhase } from "@foldy/frame/adapter"` · `ExprPhase`

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

type Row = { x: number }
type Phase = Extract<Frame.ExprPhase, "row">
const above = ($: Frame.Fields<Row>): Frame.Expr<boolean, Phase> =>
  $.x.gt(0)
const plan = Frame.fromRows([{ x: 1 }, { x: 0 }]).pipe(
  Frame.summarize($ => ({ n: Frame.countWhere(above($)) })),
)

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Expected output

```json
[{"n":1}]
```

## See also

- [Expressions](/foldy/docs/expressions.md)

[`Frame.Expr`](/foldy/docs/reference/frame/Frame.Expr.md) · [`Frame.summarize`](/foldy/docs/reference/frame/Frame.summarize.md) · [`Frame.count`](/foldy/docs/reference/frame/Frame.count.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/expr.ts#L6)
