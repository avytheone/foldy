# Float64Moments

`@foldy/frame/adapter` · class

A mutable accumulator for first and second moments of finite binary64 values. Each instance starts empty. Skip missing cells before calling `add`.

```ts
import { Float64Moments } from "@foldy/frame/adapter"
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Float64Moments } from "@foldy/frame/adapter"

const state = new Float64Moments()
state.add(1, 2)
state.add(3, 6)
const gaps = new Float64Moments()
gaps.addDifference(3, 1)
const population = state.finish({
  operator: "variance", value: { _tag: "Literal", value: 1 }, ddof: 0,
})
console.log(JSON.stringify({
  count: state.count, mean: state.mean(), sampleVariance: state.variance(),
  difference: state.difference(gaps), population, sd: state.stdDev(0),
  covariance: state.covariance(), r: state.correlation(),
}))
```

Expected output

```json
{"count":2,"mean":2,"sampleVariance":2,"difference":0,"population":1,"sd":1,"covariance":4,"r":1}
```

## Behavior

Use `add(x, y)` for every complete pair, or `addDifference(x, y)` for one observation of the difference. `difference(other, offset)` subtracts another mean or number and an optional offset of zero by default. Variance, standard deviation and covariance default to `ddof = 1`. Insufficient counts or a correlation with zero spread give null.

## TypeScript

```ts
new (): Float64Moments
```

```ts
addDifference: (x: number, y: number) => void
add: (x: number, y?: number) => void
count: number
mean: () => number | null
difference: (other: Float64Moments | number, offset?: number) => number | null
variance: (ddof?: number) => number | null
stdDev: (ddof?: number) => number | null
covariance: (ddof?: number) => number | null
correlation: () => number | null
finish: (spec: MomentSpec) => number | null
```

- [`Float64Moments.add`](/foldy/docs/reference/frame/adapter/Float64Moments/#member-add) — Add one finite `x`. For paired statistics, supply a finite `y` on every call. Skip any incomplete pair before updating the state.
- [`Float64Moments.addDifference`](/foldy/docs/reference/frame/adapter/Float64Moments/#member-addDifference) — Record one observation of x − y before rounding. This is a univariate sample of differences, suitable for estimating their spread.
- [`Float64Moments.count`](/foldy/docs/reference/frame/adapter/Float64Moments/#member-count) — Number of updates since construction, initially zero.
- [`Float64Moments.mean`](/foldy/docs/reference/frame/adapter/Float64Moments/#member-mean) — Return the mean of x, or `null` for an empty accumulator.
- [`Float64Moments.difference`](/foldy/docs/reference/frame/adapter/Float64Moments/#member-difference) — Subtract a reference value or another sample’s mean and then the optional offset (default 0). An empty sample on either side gives `null`.
- [`Float64Moments.variance`](/foldy/docs/reference/frame/adapter/Float64Moments/#member-variance) — Sum squared deviations of x and divide by `count - ddof`. The default `ddof` is 1. The result is `null` when the count is at most `ddof`. Validate nonnegative integer degrees of freedom before calling.
- [`Float64Moments.stdDev`](/foldy/docs/reference/frame/adapter/Float64Moments/#member-stdDev) — Compute the standard deviation of x, in the original units. The default `ddof` is 1. The result is `null` when the count is at most `ddof`. Validate nonnegative integer degrees of freedom before calling.
- [`Float64Moments.covariance`](/foldy/docs/reference/frame/adapter/Float64Moments/#member-covariance) — Use pairs to estimate covariance. The default `ddof` is 1. The result is `null` when the count is at most `ddof`. Validate nonnegative integer degrees of freedom before calling.
- [`Float64Moments.correlation`](/foldy/docs/reference/frame/adapter/Float64Moments/#member-correlation) — Pearson correlation of a paired sample. Returns `null` for an empty sample or zero spread on either axis.
- [`Float64Moments.finish`](/foldy/docs/reference/frame/adapter/Float64Moments/#member-finish) — Use a `MomentSpec` to choose a reduction of the accumulated observations. It dispatches on the operator and correction only. Evaluate the expressions and call `validateMoment` before reducing.

## See also

- [Writing an adapter](/foldy/docs/adapters.md)

[`Float64Moments.pairwise`](/foldy/docs/reference/frame/adapter/Float64Moments.pairwise.md) · [`validateMoment`](/foldy/docs/reference/frame/adapter/validateMoment.md) · [`Frame.variance`](/foldy/docs/reference/frame/Frame.variance.md) · [`MomentSpec`](/foldy/docs/reference/frame/adapter/MomentSpec.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/internal/moments.ts#L17)
