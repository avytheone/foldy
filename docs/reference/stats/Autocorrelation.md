# Autocorrelation

`@foldy/stats` · type

The first item of `lags` describes lag 1, or one `step` in the original time units. Lag zero is omitted. A successful calculation has no dropped observations.

```ts
import type { Autocorrelation } from "@foldy/stats"
```

## TypeScript

```ts
interface Autocorrelation extends SampleSize {
    readonly step: number;
    readonly lags: readonly LagDiagnostic[];
}
```

```ts
n: number
dropped: number
```

- [`Autocorrelation.n`](/foldy/docs/reference/stats/Autocorrelation/#member-n) — Length of the ordered time series.
- [`Autocorrelation.dropped`](/foldy/docs/reference/stats/Autocorrelation/#member-dropped) — Always zero on success. A missing time or value fails because dropping a period changes the meaning of a lag.
- [`Autocorrelation.step`](/foldy/docs/reference/stats/Autocorrelation/#member-step) — Spacing in time units. Lag k compares observations separated by `k × step`.
- [`Autocorrelation.lags`](/foldy/docs/reference/stats/Autocorrelation/#member-lags) — One `LagDiagnostic` for each requested positive lag in ascending order. Index zero contains lag one.

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import {
  Stats, type Autocorrelation, type AutocorrelationOptions, type LagDiagnostic,
} from "@foldy/stats"

const data = Frame.fromRows([{ t: 1, y: 1 }, { t: 3, y: 3 }, { t: 2, y: 2 }])
const settings: AutocorrelationOptions = { lags: 1, modelDf: 1 }
const read = data.pipe(
  Stats.autocorrelation({ time: $ => $.t, value: $ => $.y, ...settings }),
  Effect.provide(Frame.local),
)
const result: Autocorrelation = await Effect.runPromise(read)
console.log(JSON.stringify(result.lags.map((d: LagDiagnostic) => [d.lag, d.acf, d.pValue])))
```

Expected output

```json
[[1,0,null]]
```

## See also

- [Which week moved the line?](/foldy/docs/diagnostics.md)

[`Stats.autocorrelation`](/foldy/docs/reference/stats/Stats.autocorrelation.md) · [`LagDiagnostic`](/foldy/docs/reference/stats/LagDiagnostic.md) · [`SampleSize`](/foldy/docs/reference/stats/SampleSize.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/diagnostics.ts#L70)
