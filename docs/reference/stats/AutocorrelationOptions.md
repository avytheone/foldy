# AutocorrelationOptions

`@foldy/stats` · type

`lags` is the last lag to report. Use a finite positive `step` (default 1). Subtract a nonnegative integer `modelDf` (default 0) for fitted degrees of freedom. Only `missing: "fail"` is supported.

```ts
import type { AutocorrelationOptions } from "@foldy/stats"
```

## TypeScript

```ts
interface AutocorrelationOptions {
    readonly lags: number;
    readonly modelDf?: number;
    readonly step?: number;
    readonly missing?: "fail";
}
```

- [`AutocorrelationOptions.lags`](/foldy/docs/reference/stats/AutocorrelationOptions/#member-lags) — Largest lag to report. Use a positive safe integer smaller than the observation count.
- [`AutocorrelationOptions.modelDf`](/foldy/docs/reference/stats/AutocorrelationOptions/#member-modelDf) — Nonnegative safe integer. Each Ljung–Box test uses `lag - modelDf` degrees of freedom. If the result is zero or negative, `pValue` is `null`. Default `0`.
- [`AutocorrelationOptions.step`](/foldy/docs/reference/stats/AutocorrelationOptions/#member-step) — Positive finite spacing between adjacent numeric time keys. Default `1`.
- [`AutocorrelationOptions.missing`](/foldy/docs/reference/stats/AutocorrelationOptions/#member-missing) — Only `fail` is supported. Removing a missing observation would change the lag. Default `"fail"`.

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

[`Stats.autocorrelation`](/foldy/docs/reference/stats/Stats.autocorrelation.md) · [`LagDiagnostic`](/foldy/docs/reference/stats/LagDiagnostic.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/diagnostics.ts#L51)
