# API reference

Look up a symbol by package, then follow its guide for an executable example. Most transformations accept the frame first or return a function for `pipe`. For `Stats.Ols`, `Stats.Glm` and `Stats.Pca`, see [model declarations](../../stats/docs/models.md) and the [statistics API](../../stats/docs/stats-api.md).

## Frame inputs

Import from `@foldy/frame`. A `Frame<A, E, R>` describes rows of type `A` with input failures `E` and services `R`. [Types and layers](layers.md).

| Call | Contract |
| --- | --- |
| `Frame.fromRows(rows)` | Typed array. Add `{ schema }` to decode the entire array at execution. |
| `Frame.fromEffect(read)` | Run a read on every execution. For unknown input supply `{ schema }` for one row. |
| `Frame.fromStream(stream)` | Subscribe at run time. `{ schema }` decodes requested records one by one. |
| `Frame.Row<T>`, `Frame.Error<T>`, `Frame.Services<T>` | Extract a plan’s row, error and service types. |
| `Frame.Transform<A, B>` | Reusable plan transformation that preserves `E` and `R`. |

## Rows, columns and expressions

[Write a predicate or select positions](queries.md). [Control rounding](arithmetic.md).

| Operation | Result |
| --- | --- |
| `Rows.where(predicate)`, `Filter(name, { requires, where })` | Keep true results. Reuse a named rule across compatible frames. |
| `Frame.requireValues(...keys)` | Remove missing fields’ rows and narrow the type. |
| `Rows.orderBy($ => [$.id.asc()])` | Ordered by one or more `SortKey` values. Use `desc()` for descending. |
| `Rows.slice(start, end?)`, `Rows.takeAt(positions)` | Half-open range or exact positions. Negative offsets count from the end. |
| `Index.by(...keys).loc(labels)` | Strict ordered label lookup. |
| `Rows.dropDuplicates({ by, keep })` | Keep full rows using `"first"`, `"last"` or `"none"`. |
| `Frame.distinct(...keys)` | Unique projected keys, or unique whole rows without keys. |
| `Columns.select(build)`, `Columns.derive(build)` | Project fields, or add and replace fields. |
| `Expr.literal`, `Expr.ifElse`, `Expr.ratio` | Constant, conditional, division with null on zero. |
| `eq`, `lt`, `lte`, `gt`, `gte`, `isIn`, `and`, `or` | Comparisons and nullable boolean expressions. |
| `isNull`, `isNotNull`, `fillNull` | Test or replace missing values. |
| `add`, `sub`, `mul`, `div`, `asString`, `toFloat64` | Arithmetic and explicit conversion. |
| `sqrt`, `log`, `exp` | Square root, natural logarithm and exponential. See [domains and precision](arithmetic.md). |
| `Fields<A>` | Input type for a selector working with the expression fields of row A. |
| `Frame.withArithmetic({ mode: "exact-rational", inputs: "binary64-exact" })` | Exact rational evaluation of finite double inputs locally. |

## Groups and series

[Group and summarize](aggregation.md) or [compute a value for each row in a window](window.md).

| Operation | Result |
| --- | --- |
| `Frame.groupBy(keys)` | A `Grouped` query awaiting a summary. |
| `Frame.summarize(build)` | One row per group or one global row. |
| `Agg.count`, `Agg.countWhere`, `Agg.nUnique`, `Agg.share` | Row count, matches, distinct count, share of known answers. |
| `Agg.sum`, `Agg.mean`, `Agg.min`, `Agg.max`, `Agg.weightedMean` | Summaries of known values. |
| `Agg.variance`, `Agg.stdDev` | Sample dispersion by default. Change the divisor with `{ ddof: 0 }`. |
| `Agg.covariance(x, y, options?)`, `Agg.correlation(x, y)` | Covariance or Pearson correlation on complete pairs. |
| `Agg.quantile(expr, p, { method })` | Group quantile using `"linear"` or `"nearestRank"`. |
| `Frame.series(plan, column)`, `Series.fromValues(values)` | A single column or array as a lazy series. |
| `Series.quantile(series, p, { method, empty: "null" })` | Effect of a single number or null. |
| `Frame.window(options)` | Ordered `lag` or whole-partition `max`. |

## Combine and reshape

- [`Frame.join(right, { on, how, cardinality })`](combine.md) supports `"inner"` and `"left"` with explicit `JoinCardinality`.
- [`Frame.concat(first, ...others)`](combine.md) appends compatible frames in order. Pass all arguments directly.
- [`Frame.diff(after, { key, compare })`](combine.md) returns `DiffRow` values for changes, additions and removals.
- [`Frame.pivot({ index, columns, values, levels, fill })`](reshape.md) turns named levels into columns.
- [`Frame.unpivot({ columns, namesTo, valuesTo })`](reshape.md) emits one row per selected column.

## Execute and inspect

[Plans and snapshots](execution.md) · [Failure tags and recovery](results.md) · [Implement an executor](adapters.md)

| Operation | Result |
| --- | --- |
| `Frame.explain(plan)` | A synchronous `PlanView` containing `PlanNodeView` entries. |
| `Frame.check(plan)` | Validate through `Executor` without reading. |
| `Frame.limit(n)` | A new frame with a row limit. |
| `Frame.collect`, `Frame.collect({ maxRows })` | Effect returning a full array or failing with `OutputLimitExceeded`. |
| `Frame.preview({ rows })` | Effect returning a prefix. |
| `Frame.stream(plan)`, `Frame.run(sink)` | Effect stream or sink result. |
| `Frame.write(target)`, `Target.file(format, path, options?)` | Native export. `Sink.file` is a deprecated alias. |
| `Frame.materialize(plan)`, `Frame.withMaterialized(plan, use)` | A scoped `Frame.Materialized<A>` or the result of using one. |
| `Frame.local`, `Executor.make`, `Executor.of` | Local layer, partial or full `ExecutorService` constructor. |

## Other packages

- `@foldy/frame/adapter` provides [executor contracts](adapters.md), including `Plan`, `Output`, `SeriesPlan`, `external` and `decodedStream`.
- `@foldy/io` exports [Source.jsonl](../../io/docs/README.md), [Source.csv](../../io/docs/csv.md), [Destination.csv, Destination.jsonl and FileWriter](../../io/docs/destinations.md), `isLocalFilePath`, `SourceError`, `RecordError` and `WriteError`. [NodeFiles](layers.md) lives in `@foldy/io/node`.
- `@foldy/polars` exports [Polars.scanParquet, Polars.sinkParquet](../../polars/docs/README.md) and `Polars.layerReadOnly`, `Polars.layer`, `Polars.layerWithoutDependencies`.
- `@foldy/stats` exports [Stats, Distribution and StatsError](../../stats/docs/stats-api.md). See [the listening booth experiment](../../stats/docs/README.md) for statistical tests and fitted models.
