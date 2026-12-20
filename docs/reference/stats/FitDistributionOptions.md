# FitDistributionOptions

`@foldy/stats` · type

Select `family` first. `NoInfer` keeps the measurement from widening the family. Only `bernoulli` also accepts boolean observations.

```ts
import type { FitDistributionOptions } from "@foldy/stats"
```

## TypeScript

```ts
interface FitDistributionOptions<A extends object, F extends FitFamily> extends SampleOptions {
    readonly family: F;
    readonly value: Selector<A, NoInfer<F> extends "bernoulli" ? number | boolean : number>;
}
```

```ts
missing?: "fail" | "drop"
maxRows?: number
```

- [`FitDistributionOptions.missing`](/foldy/docs/reference/stats/FitDistributionOptions/#member-missing) — By default, drop whole rows with `null` or `undefined` in any selected field before validating the remaining cells. With `fail`, missing values are errors. A retained `NaN` or infinity gives `InvalidObservation`. Default `"drop"`.
- [`FitDistributionOptions.maxRows`](/foldy/docs/reference/stats/FitDistributionOptions/#member-maxRows) — Nonnegative safe integer limiting input rows before dropping missing observations. Omit for no cap. Exceeding it fails with `Frame.OutputLimitExceeded`.
- [`FitDistributionOptions.family`](/foldy/docs/reference/stats/FitDistributionOptions/#member-family) — Select a distribution and its allowed observations. A literal family name determines the parameter type.
- [`FitDistributionOptions.value`](/foldy/docs/reference/stats/FitDistributionOptions/#member-value) — Select one measurement. Only the Bernoulli family also accepts booleans.

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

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

Expected output

```json
{"probability":0.5}
```

## Behavior

`normal` accepts finite numbers. `logNormal`, `gamma` and `weibull` require positive values, `exponential` accepts zero too. `beta` needs values strictly between 0 and 1. Use nonnegative safe integer counts for `poisson`, 0/1 or booleans for `bernoulli`. For Poisson the fitted mean must also be at most 100,000,000 or the law constructor gives `InvalidArgument`.

## See also

- [Demand and distributions](/foldy/docs/distributions.md)

[`Stats.fitDistribution`](/foldy/docs/reference/stats/Stats.fitDistribution.md) · [`FitFamily`](/foldy/docs/reference/stats/FitFamily.md) · [`SampleOptions`](/foldy/docs/reference/stats/SampleOptions.md) · [`Selector`](/foldy/docs/reference/stats/Selector.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/fitting.ts#L22)
