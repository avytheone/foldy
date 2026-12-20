# LagWindow

`@foldy/frame/adapter` · type

The second argument of ordered window builders. It supports offsets, directional fills and row numbering. Each expression belongs to this window only.

```ts
import type { LagWindow } from "@foldy/frame/adapter"
```

## TypeScript

```ts
interface LagWindow {
    lag<A>(value: Expr<A>, offset?: number): Expr<A | null>;
    lead<A>(value: Expr<A>, offset?: number): Expr<A | null>;
    forwardFill<A>(value: Expr<A>): Expr<Filled<A>>;
    backwardFill<A>(value: Expr<A>): Expr<Filled<A>>;
    rowNumber(): Expr<number>;
}
```

- [`LagWindow.lag`](/foldy/docs/reference/frame/adapter/LagWindow/#member-lag) — Look back by a positive safe integer number of rows, default 1. Count gaps. Outside the partition return `null`.
- [`LagWindow.lead`](/foldy/docs/reference/frame/adapter/LagWindow/#member-lead) — Look ahead by a positive safe integer number of rows, default 1. Count gaps. Outside the partition return `null`.
- [`LagWindow.forwardFill`](/foldy/docs/reference/frame/adapter/LagWindow/#member-forwardFill) — Keep the current value or carry the latest known value forward within the partition. Leading gaps stay `null`.
- [`LagWindow.backwardFill`](/foldy/docs/reference/frame/adapter/LagWindow/#member-backwardFill) — Keep the current value or borrow the next known value within the partition. Trailing gaps stay `null`. Beware of future data.
- [`LagWindow.rowNumber`](/foldy/docs/reference/frame/adapter/LagWindow/#member-rowNumber) — Count from 1 within each ordered partition. Even complete ties receive different positions in input order.

### Supporting types

```ts
type Filled<A> = A extends null | undefined ? null : A;
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import type { LagWindow, WholePartitionWindow } from "@foldy/frame/adapter"

const read = Frame.fromRows([{ t: 1, x: 7 }, { t: 2, x: 4 }]).pipe(
  Frame.window({
    partitionBy: () => [], orderBy: $ => [$.t.asc()],
    derive: ($, w: LagWindow) => ({ previous: w.lag($.x) }),
  }),
  Frame.window({
    partitionBy: () => [], frame: "whole-partition",
    derive: ($, w: WholePartitionWindow) => ({ peak: w.max($.x) }),
  }),
  Frame.select($ => ({ previous: $.previous, peak: $.peak })),
  Frame.collect, Effect.provide(Frame.local),
)
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Expected output

```json
[{"previous":null,"peak":7},{"previous":7,"peak":7}]
```

## See also

- [Writing an adapter](/foldy/docs/adapters.md)

[`Frame.window`](/foldy/docs/reference/frame/Frame.window.md) · [`WholePartitionWindow`](/foldy/docs/reference/frame/adapter/WholePartitionWindow.md) · [`Frame.Expr`](/foldy/docs/reference/frame/Frame.Expr.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/frame.ts#L292)
