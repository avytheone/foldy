# LagDiagnostic

`@foldy/stats` · type

`acf` uses a common denominator for all lags. `pacf` accounts for intervening lags via the Yule–Walker equations. `ljungBox` accumulates evidence through the current lag. Its p-value is null when `lag - modelDf` is nonpositive.

```ts
import type { LagDiagnostic } from "@foldy/stats"
```

## TypeScript

```ts
interface LagDiagnostic {
    readonly lag: number;
    readonly acf: number;
    readonly pacf: number;
    readonly ljungBox: number;
    readonly df: number;
    readonly pValue: number | null;
}
```

- [`LagDiagnostic.lag`](/foldy/docs/reference/stats/LagDiagnostic/#member-lag) — Distance in observation steps, starting at one.
- [`LagDiagnostic.acf`](/foldy/docs/reference/stats/LagDiagnostic/#member-acf) — Sum of lagged products of centered observations divided by the full sum of squared deviations.
- [`LagDiagnostic.pacf`](/foldy/docs/reference/stats/LagDiagnostic/#member-pacf) — Partial autocorrelation after accounting for the intervening lags, computed by the Levinson–Durbin recursion.
- [`LagDiagnostic.ljungBox`](/foldy/docs/reference/stats/LagDiagnostic/#member-ljungBox) — Cumulative Ljung–Box Q for lags 1 through this lag. A large value can reflect an earlier lag.
- [`LagDiagnostic.df`](/foldy/docs/reference/stats/LagDiagnostic/#member-df) — `lag − modelDf`, degrees of freedom left for the chi-square comparison.
- [`LagDiagnostic.pValue`](/foldy/docs/reference/stats/LagDiagnostic/#member-pValue) — Approximate upper-tail probability for Q. Returns `null` when the degrees of freedom are zero or negative.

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

[`Stats.autocorrelation`](/foldy/docs/reference/stats/Stats.autocorrelation.md) · [`AutocorrelationOptions`](/foldy/docs/reference/stats/AutocorrelationOptions.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/diagnostics.ts#L61)
