# GlmFamily

`@foldy/stats` · type

`"binomial"` uses the logit link for a boolean or 0/1 response. `"poisson"` uses the log link for nonnegative safe integer counts. Only Poisson accepts a positive `exposure`, whose logarithm enters as an offset.

```ts
import type { GlmFamily } from "@foldy/stats"
```

## TypeScript

```ts
type GlmFamily = Exclude<Family, "gaussian">;
```

### Supporting types

```ts
type Family = "gaussian" | "binomial" | "poisson";
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type GlmFit, type GlmOptions, type GlmFamily } from "@foldy/stats"

const data = Frame.fromRows([
  { x: 1, y: 3 }, { x: 2, y: 4 },
  { x: 3, y: 6 }, { x: 4, y: 9 },
])
type Row = Frame.Row<typeof data>
const family = "poisson" satisfies GlmFamily
const options: GlmOptions<Row, "size", typeof family> = {
  family, response: $ => $.y,
  predictors: $ => ({ size: $.x }),
}
const read = data.pipe(
  Stats.glm(options),
  Effect.provide(Frame.local),
)
const result: GlmFit<Row, "size", typeof family> = await Effect.runPromise(read)
console.log(JSON.stringify([result.family, result.n, result.hasExposure]))
```

Expected output

```json
["poisson",4,false]
```

## See also

- [Counts and probabilities](/foldy/docs/generalized-models.md)

[`Stats.glm`](/foldy/docs/reference/stats/Stats.glm.md) · [`Stats.ols`](/foldy/docs/reference/stats/Stats.ols.md) · [`GlmOptions`](/foldy/docs/reference/stats/GlmOptions.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/regression.ts#L19)
