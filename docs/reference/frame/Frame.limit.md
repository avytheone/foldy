# Frame.limit

`@foldy/frame` · function

Restrict the input of all following steps to at most the first `n` rows. The result remains a lazy frame.

```ts
import { Frame } from "@foldy/frame"
```

```text
Frame.limit(plan, 10)
plan.pipe(Frame.limit(10))
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

### In a pipe

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const data = Frame.fromRows([{ x: 1 }, { x: 2 }])
const plan = data.pipe(
  Frame.limit(1),
  Frame.summarize(() => ({ rows: Frame.count() })),
)

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

### Direct call

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const data = Frame.fromRows([{ x: 1 }, { x: 2 }])
const plan = Frame.limit(data, 1).pipe(
  Frame.summarize(() => ({ rows: Frame.count() })),
)

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

### Expected output of either program

```json
[{"rows":1}]
```

## Behavior

Use a nonnegative safe integer. Zero gives no rows. Shorter inputs are left intact, including missing cells. Invalid bounds fail with `Frame.InvalidPlan`. Local and Polars execution both support limits. Earlier sorts or join validation may still read the entire source.

## TypeScript

Overload 1

```ts
(rows: number): SameRows
```

Overload 2

```ts
<A extends object, E, R>(self: Frame<A, E, R>, rows: number): Frame<A, E, R>
```

### Supporting types

```ts
type SameRows = <A extends object, E, R>(self: Frame<A, E, R>) => Frame<A, E, R>;
```

### Other import paths

- `import type { limit } from "@foldy/frame/adapter"` · `typeof limit`

## See also

- [Results and failures](/foldy/docs/results.md)

- [Find the most influential shift](/foldy/docs/examples/stats/weekly-errors.md)
- [Find a weekly pattern in forecast errors](/foldy/docs/examples/forecast/changes.md)
- [Replay seven Sunday orders](/foldy/docs/examples/forecast/backtest.md)

[`Frame.preview`](/foldy/docs/reference/frame/Frame.preview.md) · [`Frame.collect`](/foldy/docs/reference/frame/Frame.collect.md) · [`Frame.slice`](/foldy/docs/reference/frame/Frame.slice.md) · [`Frame.orderBy`](/foldy/docs/reference/frame/Frame.orderBy.md) · [`Frame`](/foldy/docs/reference/frame/Frame.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/frame.ts#L399)
