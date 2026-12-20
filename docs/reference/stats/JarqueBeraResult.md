# JarqueBeraResult

`@foldy/stats` · type

The statistic is n/6 times skewness squared plus one quarter of squared excess kurtosis inside the same factor. These are unadjusted moments, so the numbers can differ from `Stats.describe`.

```ts
import type { JarqueBeraResult } from "@foldy/stats"
```

## TypeScript

```ts
interface JarqueBeraResult extends TestResult {
    readonly skewness: number;
    readonly excessKurtosis: number;
}
```

```ts
statistic: number
pValue: number
n: number
dropped: number
```

- [`JarqueBeraResult.n`](/foldy/docs/reference/stats/JarqueBeraResult/#member-n) — Number of rows retained for this calculation.
- [`JarqueBeraResult.dropped`](/foldy/docs/reference/stats/JarqueBeraResult/#member-dropped) — Rows skipped for missing values in the selected columns. Rows removed by earlier query steps never enter this count.
- [`JarqueBeraResult.skewness`](/foldy/docs/reference/stats/JarqueBeraResult/#member-skewness) — Standardized third central moment without the small-sample adjustment used by `Stats.describe`.
- [`JarqueBeraResult.excessKurtosis`](/foldy/docs/reference/stats/JarqueBeraResult/#member-excessKurtosis) — Fourth standardized moment minus 3, also without a small-sample adjustment.
- [`JarqueBeraResult.statistic`](/foldy/docs/reference/stats/JarqueBeraResult/#member-statistic) — `n / 6 × (skewness² + excessKurtosis² / 4)`. Large values indicate departure from normal shape.
- [`JarqueBeraResult.pValue`](/foldy/docs/reference/stats/JarqueBeraResult/#member-pValue) — Upper-tail probability in the asymptotic chi-square reference with two degrees of freedom. Small samples can give poor calibration.

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type JarqueBeraResult } from "@foldy/stats"

const data = Frame.fromRows([
  { flag: true, x: 4 }, { flag: true, x: 6 },
  { flag: false, x: 1 }, { flag: false, x: 3 },
])
const read = data.pipe(
  Stats.jarqueBera({ value: $ => $.x }),
  Effect.provide(Frame.local),
)
const result: JarqueBeraResult = await Effect.runPromise(read)
console.log(JSON.stringify([result.n, Number(result.skewness.toFixed(2))]))
```

Expected output

```json
[4,0]
```

## See also

- [Which week moved the line?](/foldy/docs/diagnostics.md)

[`Stats.jarqueBera`](/foldy/docs/reference/stats/Stats.jarqueBera.md) · [`Stats.describe`](/foldy/docs/reference/stats/Stats.describe.md) · [`TestResult`](/foldy/docs/reference/stats/TestResult.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/groups.ts#L46)
