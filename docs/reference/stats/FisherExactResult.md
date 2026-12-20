# FisherExactResult

`@foldy/stats` · type

`observed` uses true then false on both axes, groups by rows and outcomes by columns. For [[a, b], [c, d]] the sample odds ratio and statistic are ad / bc. Infinity is possible, and JSON stringification turns it into null.

```ts
import type { FisherExactResult } from "@foldy/stats"
```

## TypeScript

```ts
interface FisherExactResult extends TestResult {
    readonly alternative: Alternative;
    readonly oddsRatio: number;
    readonly observed: Table2x2;
}
```

```ts
statistic: number
pValue: number
n: number
dropped: number
```

- [`FisherExactResult.n`](/foldy/docs/reference/stats/FisherExactResult/#member-n) — Number of rows retained for this calculation.
- [`FisherExactResult.dropped`](/foldy/docs/reference/stats/FisherExactResult/#member-dropped) — Rows skipped for missing values in the selected columns. Rows removed by earlier query steps never enter this count.
- [`FisherExactResult.pValue`](/foldy/docs/reference/stats/FisherExactResult/#member-pValue) — Under the null model, probability of an outcome at least as extreme by this test’s rule. Read it alongside the effect size and assumptions.
- [`FisherExactResult.alternative`](/foldy/docs/reference/stats/FisherExactResult/#member-alternative) — Direction chosen for the test. Decide before seeing the sample which tail or tails count as evidence.
- [`FisherExactResult.observed`](/foldy/docs/reference/stats/FisherExactResult/#member-observed) — For `[[a, b], [c, d]]`, rows are group true then false. In each row the first cell counts successes.
- [`FisherExactResult.oddsRatio`](/foldy/docs/reference/stats/FisherExactResult/#member-oddsRatio) — Sample odds ratio `ad / bc`. Can be `Infinity` when b or c is zero. Check with `Number.isFinite` before serializing to JSON, which would turn infinity into `null`.
- [`FisherExactResult.statistic`](/foldy/docs/reference/stats/FisherExactResult/#member-statistic) — Equal to `oddsRatio`. The exact p-value is obtained from tables with the same margins.

### Supporting types

```ts
type Table2x2 = readonly [
    readonly [
        number,
        number
    ],
    readonly [
        number,
        number
    ]
];
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type FisherExactResult, type TestOptions } from "@foldy/stats"

const data = Frame.fromRows([
  { a: true, b: true }, { a: true, b: true }, { a: true, b: false },
  { a: false, b: true }, { a: false, b: false }, { a: false, b: false },
])
const settings: TestOptions = { alternative: "greater" }
const read = data.pipe(
  Stats.fisherExact({ group: $ => $.a, success: $ => $.b, ...settings }),
  Effect.provide(Frame.local),
)
const result: FisherExactResult = await Effect.runPromise(read)
console.log(JSON.stringify([result.observed, result.oddsRatio]))
```

Expected output

```json
[[[2,1],[1,2]],4]
```

## See also

- [Invitations and purchases](/foldy/docs/proportions.md)

[`Stats.fisherExact`](/foldy/docs/reference/stats/Stats.fisherExact.md) · [`TestResult`](/foldy/docs/reference/stats/TestResult.md) · [`Alternative`](/foldy/docs/reference/stats/Alternative.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/counts.ts#L61)
