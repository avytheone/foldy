# LagWindow

`@foldy/frame/adapter` · type

The second argument of ordered window builders. `lag` reads one preceding row within the partition. No predecessor yields null. The expression belongs to this window only.

```ts
import type { LagWindow } from "@foldy/frame/adapter"
```

## TypeScript

```ts
interface LagWindow {
    lag<A>(value: Expr<A>): Expr<A | null>;
}
```

- [`LagWindow.lag`](/foldy/docs/reference/frame/adapter/LagWindow/#member-lag) — Return the preceding row’s value in the window order. The first row gets `null`. A missing value still occupies its position. Resolve ties in `orderBy`.

## Runnable example

[Set up the workspace](/foldy/docs/start.md). Save as `main.ts` at the root and run `bun main.ts`.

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

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/frame.ts#L289)
