# Stats.fitDistribution

`@foldy/stats` · function

Estimate a distribution’s parameters by maximum likelihood and return a ready-to-query law. Keep `family` literal to infer the parameter names.

```ts
import { Stats } from "@foldy/stats"
```

```text
Stats.fitDistribution(data, options)
data.pipe(Stats.fitDistribution(options))
```

Result `Analysis<DistributionFit<F>, E, R>`

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

### In a pipe

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import {
  Stats, type DistributionFit, type FitDistributionOptions, type FitFamily,
} from "@foldy/stats"

const data = Frame.fromRows([{ ok: true }, { ok: false }])
const family = "bernoulli" satisfies FitFamily
const options: FitDistributionOptions<Frame.Row<typeof data>, typeof family> = { family, value: $ => $.ok }
const read = data.pipe(
  Stats.fitDistribution(options),
  Effect.provide(Frame.local),
)
const result: DistributionFit<typeof family> = await Effect.runPromise(read)
console.log(JSON.stringify(result.parameters))
```

### Direct call

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import {
  Stats, type DistributionFit, type FitDistributionOptions, type FitFamily,
} from "@foldy/stats"

const data = Frame.fromRows([{ ok: true }, { ok: false }])
const family = "bernoulli" satisfies FitFamily
const options: FitDistributionOptions<Frame.Row<typeof data>, typeof family> = { family, value: $ => $.ok }
const read = Stats.fitDistribution(data, options).pipe(
  Effect.provide(Frame.local),
)
const result: DistributionFit<typeof family> = await Effect.runPromise(read)
console.log(JSON.stringify(result.parameters))
```

### Expected output of either program

```json
{"probability":0.5}
```

## Behavior

`normal` accepts finite numbers. `logNormal`, `gamma` and `weibull` require positive values, `exponential` accepts zero too. `beta` needs values strictly between 0 and 1. Use nonnegative safe integer counts for `poisson`, 0/1 or booleans for `bernoulli`. For Poisson the fitted mean must also be at most 100,000,000 or the law constructor gives `InvalidArgument`.

The sample must be nonempty. Zero spread prevents normal, log-normal and shape fits. All-zero waiting times have no finite exponential rate. These cases give `ConstantSample`. Other possible failures include invalid observations, numerical overflow and lack of convergence.

A frame analysis collects the selected columns in memory. `maxRows` applies before dropping incomplete rows. With `missing: "drop"` (default), a missing cell excludes its whole row. Choose `"fail"` for `InvalidObservation`. See `SampleOptions` and `Analysis` for execution details.

## TypeScript

Overload 1

```ts
<A extends object, F extends FitFamily>(options: WithFields<FitDistributionOptions<A, F>>): <E, R>(input: Frame<A, E, R>) => Analysis<DistributionFit<F>, E, R>
```

Overload 2

```ts
<F extends FitFamily, V extends Focus<number | null | (NoInfer<F> extends "bernoulli" ? boolean : never)>>(options: SampleOptions & { readonly family: F; readonly value: V; }): <E, R>(input: Frame<FieldRow<V>, E, R>) => Analysis<DistributionFit<F>, E, R>
```

Overload 3

```ts
<A extends object, E, R, F extends FitFamily>(input: Frame<A, E, R>, options: WithFields<FitDistributionOptions<NoInfer<A>, F>>): Analysis<DistributionFit<F>, E, R>
```

## See also

- [Demand and distributions](/foldy/docs/distributions.md)

- [Allow time for the next listener](/foldy/docs/examples/stats/listening-time.md)
- [Revisit the order quantity](/foldy/docs/examples/stats/count-forecast.md)

[`FitDistributionOptions`](/foldy/docs/reference/stats/FitDistributionOptions.md) · [`FitFamily`](/foldy/docs/reference/stats/FitFamily.md) · [`DistributionFit`](/foldy/docs/reference/stats/DistributionFit.md) · [`Stats.empirical`](/foldy/docs/reference/stats/Stats.empirical.md) · [`Analysis`](/foldy/docs/reference/stats/Analysis.md) · [`SampleOptions`](/foldy/docs/reference/stats/SampleOptions.md) · [`StatsError`](/foldy/docs/reference/stats/StatsError.md) · [`WithFields`](/foldy/docs/reference/stats/WithFields.md) · [`Frame`](/foldy/docs/reference/frame/Frame.md) · [`Focus`](/foldy/docs/reference/stats/adapter/Focus.md) · [`FieldRow`](/foldy/docs/reference/stats/adapter/FieldRow.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/fitting.ts#L113)
