# Guides

Pick a task. Each guide includes the inputs, the code to run and a way to check the answer.

## Read and validate

- [Read a CSV file](/foldy/docs/csv.md) — Decode cells from a local file or byte stream and locate a malformed record.
- [Read JSON Lines](/foldy/docs/io.md) — Parse one JSON value per line, limit record size and report the failing line.
- [Validate an external batch](/foldy/docs/validate-input.md) — Decode an unknown payload before accepting any rows.
- [Handle missing values](/foldy/docs/missing-values.md) — Count missing readings, preserve zero and narrow optional fields.

## Transform and compare

- [Filter rows and compute a column](/foldy/docs/transform-rows.md) — Identify slow requests and project a stable export format.
- [Group requests and calculate a rate](/foldy/docs/group-report.md) — Keep a service visible even if it has no measured requests.
- [Data quality before loading a batch](/foldy/docs/quality.md) — Measure missing and repeated values, compare profiles and decide whether to accept a batch.
- [Join two tables without multiplying rows](/foldy/docs/join-tables.md) — Declare a lookup key and reject accidental duplicates.
- [Turn two CSV files into a JSONL report](/foldy/docs/csv-report.md) — Join two files, keep track of missing readings and verify the exported JSONL.
- [Compare two snapshots](/foldy/docs/compare-snapshots.md) — Distinguish a changed value from a new, removed or reordered row.
- [Reuse a typed transformation](/foldy/docs/reuse-transform.md) — Apply the same rule to a fixture and decoded data without losing error types.

## Scale and export

- [Process a large input incrementally](/foldy/docs/large-inputs.md) — Bound what the caller retains and identify operations that still buffer rows.
- [Write CSV and JSONL](/foldy/docs/destinations.md) — Choose a sink, encode rows and publish the result to a file.
- [Plan a Parquet query](/foldy/docs/parquet.md) — Declare a scan and a file target for a compatible executor.
- [Polars and Parquet](/foldy/docs/polars.md) — Run a native query and check which operations can stay in Polars.
- [One report, four sources](/foldy/docs/source-parity.md) — Compare an analysis across arrays, CSV, JSON Lines and Parquet.

## Analyze and predict

- [Describe a sample with missing readings](/foldy/docs/describe-sample.md) — Check the sample size, median and quartiles before interpreting the mean.
- [Fit, save and load a model](/foldy/docs/fit-and-save.md) — Train on historical jobs and predict from a restored JSON file.
- [Evaluate a forecast against a baseline](/foldy/docs/evaluate-forecast.md) — Replay identical cutoffs and compare errors per shift and per order.

## Integrate and troubleshoot

- [Services and layers](/foldy/docs/layers.md) — Provide the executor and the services a source needs at the application boundary.
- [Reactive queries with Effect Atom](/foldy/docs/reactivity.md) — Recompute on a parameter change or a successful write.
- [Writing an adapter](/foldy/docs/adapters.md) — Instrument an executor and decide when to implement a new backend.
- [Diagnose a failed query](/foldy/docs/troubleshooting.md) — Find a rule or error code, identify the failing stage and choose a fix.
