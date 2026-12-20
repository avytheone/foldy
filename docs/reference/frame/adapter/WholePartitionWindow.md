# WholePartitionWindow

`@foldy/frame/adapter` · type

The builder provided by `frame: "whole-partition"`. `max` ignores missing observations and returns null for an all-missing partition. No ordering is accepted.

```ts
import type { WholePartitionWindow } from "@foldy/frame/adapter"
```

## TypeScript

```ts
interface WholePartitionWindow {
    max<A extends Ordered | null>(value: Expr<A>): Expr<A | null>;
}
```

- [`WholePartitionWindow.max`](/foldy/docs/reference/frame/adapter/WholePartitionWindow/#member-max) — Give every row the highest known value in its partition, including rows with no observation. A partition without any known values gets `null`.

### Supporting types

```ts
type Ordered = number | bigint | string;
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

[`Frame.window`](/foldy/docs/reference/frame/Frame.window.md) · [`LagWindow`](/foldy/docs/reference/frame/adapter/LagWindow.md) · [`Frame.Expr`](/foldy/docs/reference/frame/Frame.Expr.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/frame.ts#L305)
