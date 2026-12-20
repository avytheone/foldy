# Frame.QuantileOptions

`@foldy/frame` · type

Make the quantile convention and the outcome for an empty sample visible at the call site.

```ts
import type { Frame } from "@foldy/frame"
```

`Frame.QuantileOptions`

## TypeScript

```ts
interface QuantileOptions {
    readonly method: QuantileMethod;
    readonly empty?: "null";
}
```

- [`Frame.QuantileOptions.method`](/foldy/docs/reference/frame/Frame.QuantileOptions/#member-method) — `nearestRank` selects an observed value. `linear` interpolates between adjacent ranks.
- [`Frame.QuantileOptions.empty`](/foldy/docs/reference/frame/Frame.QuantileOptions/#member-empty) — Only `null` is supported. It is the group default. Specify it explicitly on a series.

### Supporting types

```ts
type QuantileMethod = "nearestRank" | "linear";
```

### Other import paths

- `import type { QuantileOptions } from "@foldy/frame/adapter"` · `QuantileOptions`

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const data: Frame.Series<number | null> = Frame.fromValues([0, null, 4])
const options = { method: "linear", empty: "null" } satisfies Frame.QuantileOptions
const median = data.pipe(Frame.quantile(0.5, options))
console.log(JSON.stringify(
  await Effect.runPromise(median.pipe(Effect.provide(Frame.local))),
))
```

Expected output

```json
2
```

## Behavior

Specify `method`. For `"linear"`, interpolate at position `p × (n − 1)` in zero-based sorted order. For `"nearestRank"`, choose observation `ceil(p × n)` counting from one, with the minimum at zero. For [0, 4], the median is 2 with linear interpolation and 0 with nearest rank.

The group form defaults to `empty: "null"`. A series requires that option explicitly. Missing observations are skipped. An empty sample yields null.

## See also

- [Groups and quantiles](/foldy/docs/aggregation.md)

[`Frame.quantile`](/foldy/docs/reference/frame/Frame.quantile.md) · [`Frame.Series`](/foldy/docs/reference/frame/Frame.Series-type.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/agg.ts#L8)
