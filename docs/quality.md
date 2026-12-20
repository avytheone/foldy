# Data quality before loading a batch

Can we load a list of devices after cleaning their identifiers? Each known identifier must be unique. At most a quarter of the identifiers may be missing. Every device needs an activity flag.

## Measure the effect of cleaning

This small array can be read twice. To try it in [your project](/foldy/docs/start.md), install Quality, Frame and Effect. The profile needs no native engine or statistical models.

```sh
npm install --save-exact effect@4.2.1 @foldy/frame@0.1.0 @foldy/quality@0.1.0
```

```ts
import { Effect } from "effect"
import { Frame, Text } from "@foldy/frame"
import { Quality } from "@foldy/quality"

const devices = Frame.fromRows([
  { code: " a ", active: false },
  { code: "A", active: true },
  { code: null, active: false },
  { code: "B", active: true },
])

const program = Effect.gen(function*() {
  const before = yield* Quality.profile(devices, "code", "active")
  const after = yield* devices.pipe(
    Frame.derive($ => ({ code: Text.upper(Text.trim($.code)) })),
    Quality.profile("code", "active"),
  )
  const report = Quality.assess(after, {
    minRows: 1,
    columns: { code: { unique: true, maxMissingRate: 0.25 }, active: { required: true } },
  })
  const impact = Quality.diff(before, after)
  if (impact._tag === "IncompatibleProfiles") return impact
  return {
    code: after.columns.code,
    distinctChange: impact.columns.code.distinctKnown,
    violations: report.violations,
  }
})

console.log(JSON.stringify(await Effect.runPromise(program.pipe(Effect.provide(Frame.local)))))
```

```json
{
  "code": { "known": 3, "missing": 1, "missingRate": 0.25, "distinctKnown": 2, "duplicates": 1 },
  "distinctChange": -1,
  "violations": [
    { "rule": "unique", "column": "code", "status": "fail", "actual": 1, "expected": 0 }
  ]
}
```

One missing identifier in four meets the limit exactly. Both `false` values are present. The problem is the new collision. Trimming and uppercasing turned two previously different codes into `"A"`. Increasing the completeness requirement would reveal a second issue.

## Read the counts

A repeated value contributes one distinct value and one repeat for every occurrence after the first. Missing cells contribute to a separate count. This lets you accept an optional identifier while still requiring each supplied value to be unique.

**Known values and repeats**. Four devices report the serial numbers X, X, X and a missing value. Which check fails?

- Required → One missing. Three devices supplied a number. The fourth needs one.
- Unique → Two repeats. The three known numbers have one distinct value. Two occurrences remain after the first.

Measure at least one named scalar column. Supply distinct nonempty names as literals or a fixed tuple. TypeScript checks them against the row and uses those exact names in `profile.columns`, including for empty inputs. [Select](/foldy/docs/transform-rows.md) a nested scalar into its own column first. Missing properties, `undefined` and `null` count as missing. Zero, `false` and `""` are known. Any rule that turns blanks into missing values belongs in the query.

| Measure | Definition | Four rows with A, A, A and null |
| --- | --- | --- |
| `rows` | Rows of the supplied query | 4 |
| `known` | Cells with a value | 3 |
| `missing` | `rows − known` | 1 |
| `missingRate` | `missing / rows`, or `null` for zero rows | 0.25 |
| `distinctKnown` | Different known values | 1 |
| `duplicates` | `known − distinctKnown` | 2 |

[Run this four-row check](/foldy/docs/examples/quality/profile.md). For zero rows every count is zero. A nonempty column of entirely missing cells has a missing rate of 1 and zero repeats.

## Apply rules and decide whether to continue

`Quality.assess(profile, rules)` is pure. `minRows` comes first. Column names follow in ascending string order, each with `required`, `unique` and `maxMissingRate` in that order. Only enabled checks appear. Each entry gives the rule, column where applicable, actual value, expected bound and status.

- `minRows` sets an inclusive lower bound. Set it to 1 to reject empty inputs.
- `required` allows zero missing cells. `unique` allows zero repeats among known values.
- `maxMissingRate` accepts a fraction in [0, 1], including equality. Without rows the status is `"no-data"`. It stays in `checks` and does not add a violation.

`violations` contains every failed check. `passed` means this list is empty. A bad configuration such as an unknown column or a rate above 1 throws a synchronous `TypeError` or `RangeError`. A read or [record decoding error](/foldy/docs/validate-input.md) fails the measurement itself. `Frame.check` checks the plan without reading or judging any row.

Use `yield* Quality.enforce(report)` before a write in `Effect.gen`. Success returns `void`. Failure gives [`QualityRejected`](/foldy/docs/troubleshooting/#QualityRejected) with the same report. You can also show the report without enforcing it.

## Compare the same measurements

`Quality.diff(before, after)` computes **after minus before** for rows and all column measures. A change from 0.2 to 0.4 is +0.2 in fractions, or +20 percentage points. A missing denominator on either side makes the rate change `null`. The order of names may differ. Different names, missing policies or measurement scopes give `IncompatibleProfiles` with the mismatched dimension and both settings.

`scope: "all"` means every row of the supplied query, including any explicit filters or limits. `missingPolicy: "nullish"` counts missing properties, `undefined` and `null` together. Check that the two queries cover the populations you intend to compare. The counters alone cannot identify rows that collided. [Group by the cleaned key](/foldy/docs/group-report.md) for frequencies and [join](/foldy/docs/join-tables.md) repeated groups back to rows with stable IDs. For a numerical distribution use [`Stats.describe`](/foldy/docs/describe-sample.md).

[Check that every sale found a price](/foldy/docs/prices-at-sale.md). Profile a match flag to distinguish an absent price record from a known price of zero.

[Trace a collision in the Side B catalog](/foldy/docs/catalog-quality.md) and see what happens to missing fees and invalid dates along the way.

## Budget the reads

`Quality.profile` returns a lazy Effect with the source errors and services plus `Frame.Failure` and `Frame.Executor`. Each run asks for one global `Frame.summarize` with `Frame.count`, `Frame.countWhere` and `Frame.nUnique`. The executor returns one summary row. The profile includes counts and fractions only. No sampling takes place.

For a simple local stream, one profile opens it once. Work grows with rows times selected columns. Exact distinct counting holds a set per column, so memory grows with the sum of their distinct counts. Sorting, joins and other earlier query steps have their own costs. [Polars](/foldy/docs/polars.md) runs supported aggregates natively and reports unsupported operations explicitly.

`assess`, `diff` and `enforce` require no further reads. Two profiles run two queries. To open a changing or one-shot source once, place both analyses and any approved write inside [`Frame.withMaterialized`](/foldy/docs/streams-and-snapshots.md). This deliberately stores the full local input and lets each query read the snapshot again. Return plain results from that scope.

## API in this code

[`Frame.fromRows`](/foldy/docs/reference/frame/Frame.fromRows.md) · [`Quality.profile`](/foldy/docs/reference/quality/Quality.profile.md) · [`Frame.derive`](/foldy/docs/reference/frame/Frame.derive.md) · [`Text.upper`](/foldy/docs/reference/frame/Text.upper.md) · [`Text.trim`](/foldy/docs/reference/frame/Text.trim.md) · [`Quality.assess`](/foldy/docs/reference/quality/Quality.assess.md) · [`Quality.diff`](/foldy/docs/reference/quality/Quality.diff.md) · [`Frame.local`](/foldy/docs/reference/frame/Frame.local.md)
