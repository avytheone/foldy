# QuantileSpec

`@foldy/frame/adapter` · type

Executor-ready quantile settings after overload resolution. Probability, method and empty policy are all present. The only empty policy is null.

```ts
import type { QuantileSpec } from "@foldy/frame/adapter"
```

## TypeScript

```ts
interface QuantileSpec {
    readonly p: number;
    readonly method: QuantileMethod;
    readonly empty: "null";
}
```

- [`QuantileSpec.p`](/foldy/docs/reference/frame/adapter/QuantileSpec/#member-p) — Quantile probability from 0 to 1 inclusive. Use 0.9 for the 90th percentile.
- [`QuantileSpec.method`](/foldy/docs/reference/frame/adapter/QuantileSpec/#member-method) — Select whether the result must be observed or may be interpolated between observations.
- [`QuantileSpec.empty`](/foldy/docs/reference/frame/adapter/QuantileSpec/#member-empty) — Only `null` is supported as the policy for a series without known values.

### Supporting types

```ts
type QuantileMethod = "nearestRank" | "linear";
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import type { SeriesPlan, QuantileSpec } from "@foldy/frame/adapter"

const plan: SeriesPlan<number, never, never> = {
  _tag: "Values", values: [1, 3],
}
const spec: QuantileSpec = { p: 0.5, method: "linear", empty: "null" }
const read = Frame.Executor.use(engine => engine.quantile<never, never>(plan, spec))
const result = await Effect.runPromise(read.pipe(Effect.provide(Frame.local)))
console.log(JSON.stringify(result))
```

Expected output

```json
2
```

## See also

- [Writing an adapter](/foldy/docs/adapters.md)

[`Frame.quantile`](/foldy/docs/reference/frame/Frame.quantile.md) · [`SeriesPlan`](/foldy/docs/reference/frame/adapter/SeriesPlan.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/internal/expression.ts#L19)
