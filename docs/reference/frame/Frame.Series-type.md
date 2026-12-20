# Frame.Series

`@foldy/frame` · type

A lazy one-dimensional input. `A` describes each value, `E` and `R` carry the source errors and services. Use a series quantile to obtain a scalar Effect.

```ts
import type { Frame } from "@foldy/frame"
```

`Frame.Series`

## TypeScript

```ts
type Series<A, E = never, R = never> = SeriesQuery<A, E, R>;
```

### Other import paths

- `import type { Series } from "@foldy/frame/adapter"` · `Series`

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

## See also

- [Groups and quantiles](/foldy/docs/aggregation.md)

[`Frame.fromValues`](/foldy/docs/reference/frame/Frame.fromValues.md) · [`Frame.series`](/foldy/docs/reference/frame/Frame.series.md) · [`Frame.quantile`](/foldy/docs/reference/frame/Frame.quantile.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/series.ts#L21)
