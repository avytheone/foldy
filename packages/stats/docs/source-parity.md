# One report, four sources

A migration can preserve row counts and still change a report. **Source parity** means running the same question on the same records from both systems. Compare keys, units, missing values and the actual answers before switching over.

<!-- idea:parity -->

Before retiring the old till, compare its export with the new Parquet archive. The question is the same everywhere. On a typical day, what share of receipts contain more than five records?

## Run the comparison

```sh
bun packages/stats/examples/source-parity.ts
```

[The program](../examples/source-parity.ts) writes temporary CSV, JSONL and Parquet files from a common fixture, runs one report on those files and the original array, then cleans up. Look for these four daily rows in **each** answer.

| day | units | bulkShare |
| --- | ---: | ---: |
| 2026-02-02 | 0 | 0 |
| 2026-02-03 | 5 | 0 |
| 2026-02-09 | 12 | 1 |
| 2026-02-10 | null | null |

The table shows input units next to the daily output. Exactly five misses the cutoff. The day with no known quantities stays in the report but has no share. The mean of the three known daily shares is **1/3**.

## Agree on a row contract

- The array already has typed objects. [JSON Lines](../../io/docs/README.md) decodes numeric or null `units`. The [CSV](../../io/docs/csv.md) codec uses `Schema.fromJsonString(Schema.NullOr(Schema.Finite))` to read a numeric cell or the literal text `null`. A blank cell does not mean zero.
- [Parquet](../../polars/docs/README.md) uses a nullable Float64 for `units` and strings for the keys. The program declares the file with [`Parquet.scan`](../../io/docs/parquet.md) and supplies `Polars.layerReadOnly` only to that branch. The other three use `Frame.local`.

## Cross into JavaScript once

`assessShop` filters a shop, groups by week and day, computes `Frame.share($.units.gt(5))` and sorts the dates. `Frame.collect({ maxRows: maxDays })` bounds **daily rows** returned to the application. An extra day fails with `OutputLimitExceeded`. It cannot silently bias the interval by truncating the sample.

[Bootstrap](resampling.md) works on those small daily arrays, clustering by week. With no measured days the example returns `interval: null`. The fixture has just two weeks, enough to verify repeatability across inputs and too few for a useful forecast.

## Combine sources deliberately

A CSV stream can join a JSONL stream locally. Decode matching key types first. Text `"7"` does not equal the number `7`. A plan combining CSV and a native Parquet scan fails with `UnsupportedOperation` because neither executor can read both.

If permitted, project a small lookup table in Polars, collect it with a hard row cap, supply its output schema to `Frame.fromRows` and join locally. For larger sources, prepare inputs in one supported backend.

[Why a record shop? Introduction to the Side B course](../../frame/docs/side-b.md)
