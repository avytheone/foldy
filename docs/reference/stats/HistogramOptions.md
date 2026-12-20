# HistogramOptions

`@foldy/stats` · type

Give at least one finite, strictly increasing break. Bins include their left edge. Both outer tails are retained, so there is one more count than breaks.

```ts
import type { HistogramOptions } from "@foldy/stats"
```

## TypeScript

```ts
interface HistogramOptions {
    readonly breaks: readonly number[];
    readonly closed: "left";
    readonly tails: "keep";
}
```

- [`HistogramOptions.breaks`](/foldy/docs/reference/stats/HistogramOptions/#member-breaks) — At least one finite boundary, in strictly increasing order.
- [`HistogramOptions.closed`](/foldy/docs/reference/stats/HistogramOptions/#member-closed) — `left` places a value equal to a boundary in the bin starting there.
- [`HistogramOptions.tails`](/foldy/docs/reference/stats/HistogramOptions/#member-tails) — `keep` retains both outer bins. There is one more bin than boundary.

### Other import paths

- `import type { HistogramOptions } from "@foldy/frame/adapter"` · `HistogramOptions`

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type HistogramOptions } from "@foldy/stats"

const data = Frame.fromRows([{ x: null }, { x: 2 }, { x: 4 }, { x: 5 }])
const bins: HistogramOptions = { breaks: [2, 5], closed: "left", tails: "keep" }
const plan = data.pipe(Frame.summarize($ => ({
  counts: Stats.histogram($.x, bins),
})))
const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Expected output

```json
[{"counts":[0,2,1]}]
```

## See also

- [Statistics at Side B](/foldy/docs/stats.md)

[`Stats.histogram`](/foldy/docs/reference/stats/Stats.histogram.md) · [`Frame.summarize`](/foldy/docs/reference/frame/Frame.summarize.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/internal/expression.ts#L25)
