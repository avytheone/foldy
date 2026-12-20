# Distribution.weibull

`@foldy/stats` · function

Model a lifetime whose failure rate may increase or decrease with age.

```ts
import { Distribution } from "@foldy/stats"
```

```text
Distribution.weibull({ shape: 2, scale: 4 })
```

Result `Effect.Effect<ContinuousDistribution, StatsError>`

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect } from "effect"
import { Distribution } from "@foldy/stats"

const law = await Effect.runPromise(Distribution.weibull({ shape: 2, scale: 4 }))
console.log(JSON.stringify(Number(law.survival(4).toFixed(4))))
```

Expected output

```json
0.3679
```

## Behavior

`shape` below one gives decreasing hazard and above one gives increasing hazard. At one the hazard is constant. `scale` must be positive and finite. At the scale, the survival probability is `exp(-1)` regardless of shape.

Shape parameters and degrees of freedom must fall in [10⁻⁸, 10⁸].

Run the constructor Effect to validate the parameters and obtain an immutable law. Invalid parameters give `StatsError` with `InvalidArgument`. A defined moment outside the finite Float64 range can give `NumericRange`. No frame or executor is required.

## TypeScript

```ts
(options: { readonly shape: number; readonly scale: number; }): Effect.Effect<ContinuousDistribution, StatsError, never>
```

## See also

- [Demand and distributions](/foldy/docs/distributions.md)

[`ContinuousDistribution`](/foldy/docs/reference/stats/ContinuousDistribution.md) · [`law.pdf`](/foldy/docs/reference/stats/law.pdf.md) · [`law.cdf`](/foldy/docs/reference/stats/law.cdf.md) · [`law.quantile`](/foldy/docs/reference/stats/law.quantile.md) · [`Stats.fitDistribution`](/foldy/docs/reference/stats/Stats.fitDistribution.md) · [`StatsError`](/foldy/docs/reference/stats/StatsError.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/distribution.ts#L288)
