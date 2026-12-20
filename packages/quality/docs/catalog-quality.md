# Can we load the Side B catalog?

The distributor expects one row per SKU. The import needs a nonempty catalog and a unique code on every row. The supplier treats missing fees as zero. After cleaning, will the catalog meet the rules?

A normalization step can make two identifiers equal. Keep a stable row ID alongside the key you are changing. This lets you trace a count of repeats back to the affected records.

<!-- idea:normalized-keys -->

## Run the review

From the repository root, run the [complete example](../examples/catalog.ts) to see both profiles, every check and the IDs to investigate.

```sh
bun packages/quality/examples/catalog.ts
```

| Measure | Before | After |
| --- | ---: | ---: |
| Rows | 5 | 5 |
| Known SKUs | 4 | 3 |
| Missing SKUs | 1 | 2 |
| Missing share | 20% | 40% |
| Distinct known SKUs | 4 | 2 |
| Repeats beyond the first | 0 | 1 |
| Missing fees | 1 | 0 |

**Hold this batch.** Row 4 contained spaces. After trimming, the application treats its empty code as missing. Row 5 already lacked a code. Rows 1 and 2 both became `RL-7`. Ask the supplier to resolve the conflict and supply the two missing codes. Neither fee completeness nor a stable row count guarantees that every record can be identified.

## Check and write the same rows

Here is a standalone version with an in-memory destination. It records the IDs that would have been written. The first `derive` trims the codes and parses timestamps. The second can read those new columns. Fields in a single projection all see the same input.

```ts
import { Effect, Sink } from "effect"
import { Frame, Num, Text, Time } from "@foldy/frame"
import { Quality } from "@foldy/quality"

const raw = Frame.fromRows([
  { id: 1, sku: " rl-7 ", delta: -2, fee: 0, at: "2026-03-01T20:59:00Z" },
  { id: 2, sku: "RL-7", delta: 0, fee: null, at: "2026-03-01T21:00:00Z" },
  { id: 3, sku: "ORB", delta: 1, fee: 25, at: "2026-02-30T12:00:00Z" },
  { id: 4, sku: "   ", delta: null, fee: 0, at: null },
  { id: 5, sku: null, delta: 3, fee: 10, at: "2026-03-02T03:00:00+03:00" },
])

const program = Frame.withMaterialized(raw, snapshot => Effect.gen(function*() {
  const before = yield* snapshot.pipe(Quality.profile("sku", "fee"))
  const clean = snapshot.pipe(
    Frame.derive($ => ({
      sku: Text.upper(Text.trim($.sku)),
      magnitude: Num.abs($.delta),
      fee: $.fee.fillNull(0),
      instant: Time.parseInstant($.at, { onInvalid: "null" }),
    })),
    Frame.derive($ => ({
      sku: Frame.ifElse($.sku.eq(""), null, $.sku),
      invalidAt: $.at.isNotNull().and($.instant.isNull()),
      day: Time.localDate($.instant, { timeZone: "Europe/Moscow" }),
    })),
  )
  const after = yield* clean.pipe(Quality.profile("sku", "fee"))
  const impact = Quality.diff(before, after)
  if (impact._tag === "IncompatibleProfiles") return impact
  const report = Quality.assess(after, {
    minRows: 1,
    columns: { sku: { required: true, unique: true } },
  })

  const known = clean.pipe(Frame.requireValues("sku"))
  const repeated = known.pipe(
    Frame.groupBy($ => ({ sku: $.sku })),
    Frame.summarize(() => ({ copies: Frame.count() })),
    Frame.where($ => $.copies.gt(1)),
  )
  const conflicts = yield* known.pipe(
    Frame.join(repeated, { on: ["sku"], how: "inner", cardinality: "many-to-one" }),
    Frame.select($ => ({ id: $.id })),
    Frame.orderBy($ => [$.id.asc()]),
    Frame.collect,
  )
  const invalid = yield* clean.pipe(
    Frame.where($ => $.invalidAt),
    Frame.select($ => ({ id: $.id })),
    Frame.collect,
  )

  const written: number[] = []
  const approval = yield* Effect.result(Quality.enforce(report))
  if (approval._tag === "Success") {
    yield* Frame.run(clean, Sink.forEach(row => Effect.sync(() => { written.push(row.id) })))
  }
  return {
    change: impact.columns.sku,
    conflicts, invalid,
    violations: report.violations,
    decision: approval._tag === "Failure" ? approval.failure._tag : "accepted",
    written,
  }
}))

console.log(JSON.stringify(await Effect.runPromise(program.pipe(Effect.provide(Frame.local)))))
```

```json
{
  "change": { "known": -1, "missing": 1, "missingRate": 0.2, "distinctKnown": -2, "duplicates": 1 },
  "conflicts": [{ "id": 1 }, { "id": 2 }],
  "invalid": [{ "id": 3 }],
  "violations": [
    { "rule": "required", "column": "sku", "status": "fail", "actual": 2, "expected": 0 },
    { "rule": "unique", "column": "sku", "status": "fail", "actual": 1, "expected": 0 }
  ],
  "decision": "QualityRejected",
  "written": []
}
```

`Quality.diff` reports a loss of two distinct codes. One vanished when the blank became missing, and one merged into another known value. A change of `0.2` in the missing fraction is **20 percentage points**. The counters alone cannot locate the conflict.

`Frame.requireValues` selects known keys for the diagnostic query only. Grouping and counting produce one row per key. A [many-to-one join](../../frame/docs/combine.md) brings the repeated keys back to their original IDs. Both conflicting rows remain available for review. The sink would receive the full `clean` query.

## Check the time boundary

| ID | SKU | Magnitude | Fee | Moscow day | Invalid timestamp |
| --- | --- | ---: | ---: | --- | --- |
| 1 | RL-7 | 2 | 0 | 2026-03-01 | false |
| 2 | RL-7 | 0 | 0 | 2026-03-02 | false |
| 3 | ORB | 1 | 25 | null | true |
| 4 | null | null | 0 | null | false |
| 5 | null | 3 | 10 | 2026-03-02 | false |

One minute separates the first two instants. In Moscow the clock goes from 23:59 on March 1 to 00:00 on March 2. Row 5 gives an explicit +03:00 offset. February 30 in row 3 is impossible. Row 4 supplied no timestamp. Keeping `at` lets us distinguish these cases even though both parsed values are `null`. The [time expressions](../../frame/docs/expressions.md) use integer Unix milliseconds for instants.

The timestamp issue is diagnostic here. Only the stated SKU and row-count rules decide acceptance. To try a passing batch, change the codes on rows 2, 4 and 5 to `RL-8`, `M-4` and `M-5` and correct February 30 to February 28. The same check writes IDs 1 through 5.

## Count the reads

A standalone [profile](README.md) opens a simple source once and collects one aggregate row. This review opens the original source once into a [local snapshot](../../frame/docs/streams-and-snapshots.md). Two profiles and two diagnostic queries reuse it. A join can visit the snapshot on both sides. A successful write reads it again. The diagnostic ID lists are explicit and sized for this small batch.

`Effect.result` captures only the enforcement decision. A read or write failure still reaches the error channel. To propagate `QualityRejected` directly, use `yield* Quality.enforce(report)` before `Frame.run`. The snapshot closes when the callback completes, fails or is interrupted. Keep dependent queries and the approved write inside that scope.

For a large stream, budget memory for the entire snapshot plus the exact distinct counts. If you only need one profile, omit the snapshot. [Polars](../../polars/docs/README.md) can run the projections with soft parsing, the summaries and the conflict query on Parquet. The current native executor rejects `Frame.withMaterialized` and strict time parsing with `UnsupportedOperation`. Run independent measurements against a fixed file revision when using that executor.
