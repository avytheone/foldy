# API reference

Find a Foldy type, method or error by name. Each section links to a guide and a runnable TypeScript example.

[Open the interactive example](/foldy/docs/api/#demo-api-search)

Choosing an operation? Look at one row. A [filter](/foldy/docs/start.md) decides whether to keep it. A [field optic](/foldy/docs/optics.md) lets you name a field and reuse it across queries. For one result per group of rows, use an [aggregate](/foldy/docs/aggregation.md). For a group result alongside every original row, try a [window](/foldy/docs/window.md).

| Import | Explore |
| --- | --- |
| [`@foldy/frame`](/foldy/docs/api/#frame-inputs) | [Queries](/foldy/docs/api/#rows-columns-and-expressions), [aggregates](/foldy/docs/api/#groups-and-series), [joins](/foldy/docs/api/#combine-and-reshape) and [execution](/foldy/docs/api/#execute-and-inspect) |
| [`@foldy/io`](/foldy/docs/api/#csv-and-json-lines) | CSV, JSON Lines, byte streams, [Parquet declarations](/foldy/docs/api/#parquet) and [file services](/foldy/docs/api/#file-services) |
| [`@foldy/polars`](/foldy/docs/api/#polars-executor) | Executor layers for native Parquet queries and writes |
| [`@foldy/quality`](/foldy/docs/api/#profiles-and-acceptance-rules) | Column profiles, acceptance rules and rejection |
| [`@foldy/stats`](/foldy/docs/stats-api.md) | [Model classes](/foldy/docs/api/#model-classes), [distributions](/foldy/docs/stats-api/#distribution-constructors), [tests](/foldy/docs/stats-api/#tests-and-intervals) and [diagnostics](/foldy/docs/stats-api/#diagnostics-and-principal-components) |
| [`@foldy/forecast`](/foldy/docs/forecast-api.md) | [Time series](/foldy/docs/forecast.md), [smoothing](/foldy/docs/smoothing.md), [ARIMA](/foldy/docs/arima.md) and [backtesting](/foldy/docs/backtesting.md) |
| [`effect/reactivity`](/foldy/docs/api/#reactive-queries) | Connect queries and predictions to Effect Atom |

## Profiles and acceptance rules

[Measure a batch](/foldy/docs/quality.md) · [profile.ts](/foldy/docs/examples/quality/profile.md)

| Operation | Result |
| --- | --- |
| `Quality.profile` | Run one summary over explicit scalar fields. Use `Quality.profile(rows, "sku")` or `rows.pipe(Quality.profile("sku"))`. |
| `Quality.assess` | Evaluate row count, required values, uniqueness and maximum missing rates. Collect every violation. |
| `Quality.diff` | Compare matching profiles. Subtract the earlier counts and fractions from the later ones. |
| `Quality.enforce` | Succeed with `void` or fail with `QualityRejected` using the existing report. |
| `QualityRejected` | Typed error carrying the rejected `report`. |

## Model classes

Declare `class Sales extends Stats.Ols(id, options) {}` for linear regression. Use `Stats.Glm` for probabilities and counts or `Stats.Pca` for principal components. `Sales` and `Profile` are names you choose. [Constructor options](/foldy/docs/stats-api/#model-declarations) · [Model guide](/foldy/docs/models.md) · [sales.ts](/foldy/docs/examples/stats/sales.md)

| Member | Input | Result |
| --- | --- | --- |
| `Sales.fit` | `history` | Effect yielding an independent fit. Requires `requires` and `trainOnly` columns. Also `history.pipe(Sales.fit)` or `Stats.fit(history, Sales)`. |
| `Sales.predict` | `next` | Effect reading `Sales.Current` and returning a lazy frame. Only `requires` columns are needed. |
| `model.predict` | `next` | Lazy frame from an explicit fit. Adds `as`, default `prediction`. Run with `Frame.collect`. For [time series](/foldy/docs/forecast-api/#Demand.predict) the call takes a horizon and returns an Effect. |
| `Sales.Current` | — | Service for the active fit. Provide `Layer.effect(Sales.Current, Sales.fit(history))` or `Layer.succeed(Sales.Current, model)`. |
| `Sales.Fitted` | — | Versioned Effect Schema codec. `Schema.fromJsonString(Sales.Fitted)` saves and restores a fit with the same declaration. |
| `Profile.fit` | `history` | Effect yielding a PCA fit. Training requires complete features and a unique `rowOrder` key. |
| `Profile.Current` | — | Service supplying a PCA fit to `Profile.project`. |
| `Profile.Fitted` | — | Effect Schema codec for persisting and restoring a PCA fit. |
| `Profile.project` | `next` | Effect reading `Profile.Current` to add all declared PCA axes to a lazy frame. |
| `model.project` | `next` | Lazy projection from an explicit PCA fit. [release-profile.ts](/foldy/docs/examples/stats/release-profile.md) |

## Reactive queries

Import `Atom`, `AtomRegistry` and `Reactivity` from `effect/reactivity`. Share the runtime between reads and writes. Keep the model layer alive while changing inputs. [Effect Atom](/foldy/docs/reactivity.md) · [what-if.ts](/foldy/docs/examples/stats/what-if.md) · [live-stock.ts](/foldy/docs/examples/frame/live-stock.md)

| Member | Input | Role in a query |
| --- | --- | --- |
| `Atom.runtime` | `layer` | Build a runtime with an executor and, if needed, a fitted model. |
| `Atom.make` | `initial` | Store an input such as a threshold or price. |
| `app.atom` | `get => effect` | Read inputs with `get` and recompute the result when they change. |
| `app.fn` | `<Input>()(run)` | Wrap a write in an action sharing the query’s services. |
| `Atom.mount` | `atom` | Keep a subscription alive in the current `Scope`. |
| `Atom.set` | `atom, value` | Change an input or trigger an action. |
| `Atom.getResult` | `atom, { suspendOnWaiting? }` | Read the result in Effect. Set `suspendOnWaiting: true` to await a refresh. |
| `Atom.withReactivity` | `keys` | Refresh a mounted query when any matching key is invalidated. |
| `Reactivity.mutation` | `keys` | Wrap a write to invalidate the corresponding keys after it succeeds. |
| `Reactivity.invalidate` | `keys` | Signal an external change explicitly. |
| `Reactivity.query` | `effect, keys` | Scoped queue of results, starting with the initial read. |
| `AtomRegistry.layer` | — | Provide the registry for `Atom.mount`, `Atom.set` and `Atom.getResult` in an Effect program. |
| `Reactivity.layer` | — | Supply the shared service for standalone queries and mutations. |

## CSV and JSON Lines

Import from `@foldy/io`. Use a local path, `{ name, bytes }` for input or `{ name, sink }` for output. Both formats use UTF-8. `maxRecordBytes` defaults to 1 MiB per input record. [CSV](/foldy/docs/csv.md) · [JSON Lines](/foldy/docs/io.md) · [Writing](/foldy/docs/destinations.md) · [bytes.ts](/foldy/docs/examples/io/bytes.md)

| Symbol | Input | Result |
| --- | --- | --- |
| `Source.csv` | `input, { schema, header?: true, delimiter?, maxRecordBytes? }` | Lazy frame. A header names the fields. Decode cells from strings. |
| `Source.jsonl` | `input, { schema, missingField?: "reject", maxRecordBytes? }` | Lazy frame. Decode one object per line. |
| `Destination.csv` | `output, { schema, columns, delimiter?, mode? }` | Sink for `Frame.run`. Write a header and string cells in `columns` order. Use `mode` only for a file path. |
| `Destination.jsonl` | `output, { schema, mode? }` | Row sink for `Frame.run`. Encode one object per line. Use `mode` only for a file path. |
| `isLocalFilePath` | `value` | Check local path syntax without opening a file. |

## Parquet

Import `Parquet` from `@foldy/io`. Build a plan without a driver and provide an executor when you run it. [Plan a query](/foldy/docs/parquet.md) · [parquet.ts](/foldy/docs/examples/io/parquet.md)

| Member | Contract |
| --- | --- |
| `Parquet.scan` | `Parquet.scan<Row>(path, { id: true, … })` → `Frame<Row>` over one trusted local file. Declare every field of `Row` with its physical type and nullability. |
| `Parquet.target` | `(path, { mode }?)` → native target for `Frame.write`. Defaults to `"create"`. Use `"replace"` to overwrite. |
| `parquetKind` | Source kind `"file.parquet"` for [executor authors](/foldy/docs/adapters.md). Import from `@foldy/io/files`, which also exports `Parquet`, `FileWriter` and `isLocalFilePath`. |

## File services

`NodeFiles` comes from `@foldy/io/node`. Pair the appropriate layer with `Frame.local`. `FileWriter` and the error types come from `@foldy/io`. [Layers](/foldy/docs/layers.md) · [convert.ts](/foldy/docs/examples/io/convert.md)

| Member | Contract |
| --- | --- |
| `NodeFiles.layerFileSystem` | Provides `FileSystem` for path-based reads on Node.js and Bun. |
| `NodeFiles.layerWriter` | Provides `FileWriter` for file destinations. |
| `NodeFiles.layer` | Provides both services over the same file system. |
| `FileWriter` | Service exposing `publish` for staging a file and committing it to its destination. |
| `FileWriter.layer` | Build the staging and publication service from `FileSystem` and `Path`. |
| `FileWriter.sink` | `{ path, mode }` → byte sink. `"create"` fails on collision. `"replace"` replaces the destination at publication. |
| `SourceError` | Inspect `file`, `operation` and `cause` for option or file access failures. |
| `RecordError` | Inspect `address` and `reason` for encoding, syntax, shape, schema or size failures. |
| `WriteError` | Inspect `file` and `operation` for staging, writing, publication or cleanup failures. |

## Polars executor

Import `Polars` from `@foldy/polars`. Use `Frame.check` to verify supported operations before reading. [Supported queries](/foldy/docs/polars.md) · [parquet-report.ts](/foldy/docs/examples/polars/parquet-report.md) · [write-parquet.ts](/foldy/docs/examples/polars/write-parquet.md)

| Member | Contract |
| --- | --- |
| `Polars.layerReadOnly` | Executor for reads. Native writes fail with `ExportDenied`. |
| `Polars.layer` | Executor with native writes through `NodeFiles.layerWriter`. |
| `Polars.layerWithoutDependencies` | Supply your own `FileWriter` for staging and publication. |

## Frame inputs

Use `import { Frame } from "@foldy/frame"` for queries, expressions, aggregates and types. A lazy `Frame<A, E, R>` carries row type `A`, source errors `E` and services `R`. Most transformations accept the frame first or return a function for `pipe`. [First query](/foldy/docs/start.md) · [Types and layers](/foldy/docs/layers.md) · [shelf.ts](/foldy/docs/examples/frame/shelf.md)

| Symbol | Input | Result |
| --- | --- | --- |
| `Frame.fromRows` | `rows, { schema }?` | Lazy `Frame` over an array. A row schema decodes the whole array at execution. |
| `Frame.fromEffect` | `read, { schema }?` | Repeat the read on each run. Provide a row schema for unknown input. |
| `Frame.fromStream` | `stream, { schema }?` | Subscribe at execution. Decode requested records individually. |
| `Frame.vary` | `base, lens, values` | Build one local row per value immediately, in order. Each starts from the original record. Accepts any total Effect lens. [Scenarios](/foldy/docs/optics.md) |
| `Frame.Row` | `T` | Row type of frame `T`. |
| `Frame.Error` | `T` | Source failures before execution. |
| `Frame.Services` | `T` | Services required by the source. |
| `Frame.Transform` | `A, B` | Reusable transformation from rows `A` to `B` preserving `E` and `R`. |

## Rows, columns and expressions

[Write queries](/foldy/docs/queries.md) · [catalog.ts](/foldy/docs/examples/frame/catalog.md) · [indexing.ts](/foldy/docs/examples/frame/indexing.md)

| Symbol | Input | Result |
| --- | --- | --- |
| `Frame.where` | `predicate` | Keep rows whose predicate is true. Accepts a named filter, field condition or `Selection.where` rule. |
| `Frame.Filter` | `name, { requires, where }` | Return a base class for a filter over decoded columns. Pass the declared class to `Frame.where`. |
| `Frame.requireValues` | `...keys` | Drop rows with any missing key value and narrow the types. |
| `Frame.orderBy` | `$ => [$.id.asc()]` | Sort by one or more `Frame.SortKey` values. |
| `Frame.slice` | `start, end?` | Half-open range. Negative offsets count from the end. |
| `Frame.takeAt` | `positions` | Zero-based positions in request order. Repeats and negative positions are allowed. |
| `Frame.indexBy` | `...keys` | Call `.loc(labels)` for all matches in label order. An absent label fails the query. |
| `Frame.dropDuplicates` | `{ by, keep? }` | Keep full rows. Choose `"first"` (default), `"last"` or `"none"`. |
| `Frame.distinct` | `...keys` | Project unique keys. Omit keys for unique whole rows. |
| `Frame.limit` | `n` | Restrict the plan to its first `n` rows. |
| `Frame.select` | `build`, `...fields` or `selection` | Project expressions or fields. A selection chooses rows first. Repeating a field keeps it once. |
| `Frame.update` | `selection, change` | Update one field on matching rows. Accepts `field.when(test)` or `condition.select(field)`. False and null preserve the old value. |
| `Frame.derive` | `build` or `field.over(change)` | Add or replace columns, keeping all rows and other fields. |
| `Frame.Fields` | `A` | Type of the selector argument `$` for a row of type `A`. |
| `Frame.Expr` | `A, P` | An expression of type `A` in phase `P`. Defaults to a row expression. |
| `Frame.ExprPhase` | — | Either `"row"` for one input row or `"group"` for an aggregate. |
| `Frame.SortKey` | `P` | An expression and its direction from `.asc()` or `.desc()`. |
| `Frame.literal` | `value` | Lift a constant into a row or group expression. |
| `Frame.ifElse` | `when, then, otherwise` | Select `then` for true and `otherwise` for false or missing. |
| `Frame.ratio` | `numerator, denominator` | Divide, returning `null` on zero denominator or missing input. |
| `Frame.withArithmetic` | `{ mode: "exact-rational", inputs: "binary64-exact" }` | Use exact rational arithmetic on finite binary64 inputs locally. |

### Prepare values

Import `Text`, `Num` and `Time` from `@foldy/frame`. [Parse and check timestamps](/foldy/docs/expressions.md) · [preparation.ts](/foldy/docs/examples/frame/preparation.md)

| Function | Input | Result |
| --- | --- | --- |
| `Text.trim` | `value` | Strip outer whitespace. A blank becomes `""`. |
| `Text.upper` | `value` | Unicode uppercase. |
| `Text.lower` | `value` | Unicode lowercase. |
| `Num.abs` | `value` | Absolute value, preserving exact fractions locally. |
| `Time.parseDate` | `text, options?` | Gregorian `YYYY-MM-DD` string. |
| `Time.parseInstant` | `text, options?` | Whole Unix milliseconds from an offset timestamp. |
| `Time.localDate` | `instant, { timeZone }` | Calendar day in a named zone. |

### Field optics

[Choose rows or change prices](/foldy/docs/optics.md) · [optics.ts](/foldy/docs/examples/frame/optics.md)

Import `{ Selection }` from `@foldy/frame/selection` to define rules separately from queries. The names `Offer` and `condition` below stand for a struct with optics and a row predicate.

| Member | Contract |
| --- | --- |
| `Selection.withOptics` | `Schema.Struct(fields).pipe(Selection.withOptics)` returns a new struct with the same codecs and checks. The original stays unchanged. |
| `Offer.optic` | `("price")` or `($ => $.price)` picks a required scalar key with type checking and completion. The callback receives field names. |
| `Selection.where` | `(schema, test)` requires the decoded schema shape. `(field.when(test))` requires only one field. Both return a predicate usable in `Frame.where`. |
| `condition.select` | `(...fields)` pairs the predicate with a fixed list of columns. Pass it to `Frame.select` to read or, for one field, to `Frame.update`. |
| `Selection.slice` | `(start, end?).select(...fields)` reads a half-open range of rows with the same bounds as `Frame.slice`. |
| `Selection.takeAt` | `(positions).select(...fields)` reads positions in the requested order, including negative positions and repeats. |
| `Selection` | `<Row, Fields>` describes rows and columns independently of a data source. Positional selections are read-only. |
| `Frame.field` | `(struct, name)` focuses on one required scalar field of a decoded `Schema.Struct`. A nullable field is allowed. |
| `Frame.Field` | `<Row, Key>` describes a field before a source is chosen. Also accepted by `Frame.select` and `Frame.series`. |
| `field.name` | Literal column name for keys, comparisons and other name-based operations. |
| `field.read` | `(row)` reads a value. `($)` builds a row expression in the current scope. Only this field is required. |
| `field.lens` | An Effect `Optic.Lens` on plain records. Compose it or use `get`, `replace` and `modify` in memory. Replacements skip schema validation. |
| `field.over` | `(change)` builds an update from a row expression of the same field type. |
| `field.when` | `(test)` builds a selection. The test receives the field expression and returns a boolean or nullable boolean expression. |
| `Frame.FieldSelection` | `<Key, Value>` works in `Frame.where`, `Frame.update` and `Selection.where`. Call it as a predicate in expressions such as `Frame.countWhere(selection($))`. |
| `selection.over` | `(change)` changes only cells for which the test is true. False and null preserve the old value. |
| `Frame.FieldUpdate` | `<Key, Value, Out = Value>` is a projection for `Frame.derive`. An unconditional update may narrow the type, for example with `fillNull`. Its `field` property identifies the column. |

### Expression methods

Here `expr` is a column such as `$.price` or a computed expression. [Arithmetic and domains](/foldy/docs/arithmetic.md) · [royalties.ts](/foldy/docs/examples/frame/royalties.md)

| Member | Contract |
| --- | --- |
| `expr.eq` | `(value)` compares without coercion. Use `isNull()` for missing values. |
| `expr.isIn` | `(values)` tests membership in a fixed list. Missing input stays unknown. |
| `expr.lt` | `(value)` less than. |
| `expr.lte` | `(value)` less than or equal. |
| `expr.gt` | `(value)` greater than. |
| `expr.gte` | `(value)` greater than or equal. |
| `expr.and` | `(other)` nullable logical AND. |
| `expr.or` | `(other)` nullable logical OR. |
| `expr.isNull` | `()` tests for `null` or `undefined`. |
| `expr.isNotNull` | `()` tests for a present value. |
| `expr.fillNull` | `(fallback)` replaces only missing values. |
| `expr.add` | `(value)` addition. |
| `expr.sub` | `(value)` subtraction. |
| `expr.mul` | `(value)` multiplication. |
| `expr.div` | `(value)` division. With a known numerator, zero gives `division-by-zero` locally. An ordinary Polars projection needs a nonzero literal. For a variable divisor with a null result on zero use `Frame.ratio`. |
| `expr.asString` | `()` converts a scalar to text. |
| `expr.toFloat64` | `()` rounds an exact value to binary64 at this step. |
| `expr.sqrt` | `()` square root of a nonnegative number. |
| `expr.log` | `()` natural logarithm of a positive number. |
| `expr.exp` | `()` exponential with base e. |
| `expr.asc` | `()` ascending sort key. |
| `expr.desc` | `()` descending sort key. |

## Groups and series

[Aggregate rows](/foldy/docs/aggregation.md) · [Window functions](/foldy/docs/window.md) · [groups.ts](/foldy/docs/examples/frame/groups.md) · [quantile.ts](/foldy/docs/examples/frame/quantile.md)

| Symbol | Input | Result |
| --- | --- | --- |
| `Frame.groupBy` | `$ => ({ key: $.id })` | A `Frame.Grouped` query awaiting a summary. |
| `Frame.Grouped` | `A, K, E, R` | The row type `A` and grouping keys `K`. Call `Frame.summarize` before reading the result. |
| `Frame.summarize` | `build` | One row per group or one global row. Use aggregates such as `Frame.sum` and `Frame.count`. |
| `Frame.window` | `{ partitionBy, derive, … }` | With `orderBy` use `lag`, `lead`, `rowNumber`, `forwardFill` or `backwardFill`. For `max` use `frame: "whole-partition"`. [Offsets and gaps](/foldy/docs/examples/frame/ordered-window.md) · [Neighbors](/foldy/docs/examples/frame/window.md) |
| `Frame.count` | `()` | All rows, including missing values. |
| `Frame.countWhere` | `predicate` | Number of true results. |
| `Frame.nUnique` | `value, { includeNull? }?` | Distinct scalars. Optionally count missing values as one category. |
| `Frame.share` | `predicate` | Fraction true among known answers. No known answers gives `null`. |
| `Frame.sum` | `value` | Sum of known values, or `null` for none. |
| `Frame.mean` | `value` | Mean of known values, including zero. |
| `Frame.min` | `value` | Smallest known value or `null`. |
| `Frame.max` | `value` | Largest known value or `null`. |
| `Frame.weightedMean` | `value, { weight }` | Mean of complete pairs with nonnegative weights. Zero total weight gives `null`. |
| `Frame.variance` | `value, { ddof? }?` | Variance with divisor `n - ddof`. Default `ddof = 1`. Returns `null` for `n ≤ ddof`. |
| `Frame.stdDev` | `value, { ddof? }?` | Standard deviation with the same divisor as `Frame.variance`. |
| `Frame.covariance` | `x, y, { ddof? }?` | Covariance on complete pairs. Default `ddof = 1`. |
| `Frame.correlation` | `x, y` | Pearson correlation on complete pairs. Zero spread gives `null`. |
| `Frame.VarianceOptions` | `{ ddof? }` | Options for variance, standard deviation and covariance. |
| `Frame.series` | `frame, column` | Turn a field or column expression builder into a lazy series. |
| `Frame.fromValues` | `values` | Lazy series from an array. |
| `Frame.Series` | `A, E, R` | A lazy sequence of values of type `A`. Preserves source errors and services. |
| `Frame.quantile` | `input, p, options` | An expression such as `$.days` gives a group quantile for `Frame.summarize`. A series gives an Effect of one number or `null`. Also accepts `series.pipe(Frame.quantile(p, options))`. |
| `Frame.QuantileOptions` | `{ method, empty? }` | Choose `"linear"` or `"nearestRank"` for a probability from 0 to 1. Series require `empty: "null"`. |

## Combine and reshape

[Combine tables](/foldy/docs/combine.md) · [Change shape](/foldy/docs/reshape.md) · [join.ts](/foldy/docs/examples/frame/join.md) · [pivot.ts](/foldy/docs/examples/frame/pivot.md)

| Method | Input | Result |
| --- | --- | --- |
| `Frame.join` | `right, { on, how, cardinality }` | `inner` and `left` return pairs. `semi` and `anti` keep left rows with and without a match. All require `Frame.JoinCardinality`. |
| `Frame.JoinCardinality` | — | Allowed key multiplicities are `"one-to-one"`, `"many-to-one"`, `"one-to-many"` and `"many-to-many"`. |
| `Frame.concat` | `first, ...others` | Append frames in argument order. Pass all frames directly. |
| `Frame.diff` | `after, { key, compare }` | `Frame.DiffRow` values for added, removed and changed records. |
| `Frame.DiffRow` | `Key, Before, After` | A change with `kind`, `key`, `before` and `after`. The two sides can have different types. |
| `Frame.pivot` | `{ index, columns, values, levels, fill }` | Turn the declared levels into columns. |
| `Frame.unpivot` | `{ columns, namesTo, valuesTo }` | One row for each selected column, in the specified order. |

## Execute and inspect

[Plans and snapshots](/foldy/docs/execution.md) · [Result types](/foldy/docs/results.md) · [snapshot.ts](/foldy/docs/examples/frame/snapshot.md) · [stream.ts](/foldy/docs/examples/frame/stream.md)

| Symbol | Input | Result |
| --- | --- | --- |
| `Frame.explain` | `plan` | Synchronous `Frame.PlanView` containing `Frame.PlanNodeView` entries. |
| `Frame.PlanView` | — | Plan root, nodes and required executor capabilities. |
| `Frame.PlanNodeView` | — | One step with its ID, kind, inputs and known fields. |
| `Frame.check` | `plan` | Effect checking plan support using only `Frame.Executor`. Leaves sources unopened. |
| `Frame.collect` | `plan, { maxRows? }?` | Effect returning the full array or failing with `OutputLimitExceeded` above the limit. |
| `Frame.preview` | `plan, { rows }` | Effect returning at most the requested prefix. |
| `Frame.CollectOptions` | `{ maxRows? }` | Optional size limit for the full result. |
| `Frame.PreviewOptions` | `{ rows }` | Maximum number of rows to preview. |
| `Frame.stream` | `plan` | Effect stream. Acquires resources on subscription. |
| `Frame.run` | `plan, sink` | Run an Effect sink on the row stream and preserve its result, errors and services. |
| `Frame.write` | `plan, target` | Native export through the executor. Returns an Effect of `void`. |
| `Frame.fileTarget` | `format, path, { mode? }?` | Native target. Default `"create"` fails if the path exists. |
| `Frame.Target` | — | Native write destination with a format, path and creation mode. |
| `Frame.materialize` | `plan` | Effect yielding a `Frame.Materialized<A>` valid in the caller’s `Scope`. |
| `Frame.Materialized` | `A` | A frame backed by a snapshot of rows of type `A`. |
| `Frame.withMaterialized` | `plan, use` | Read once and release the snapshot when `use` finishes, including failure or interruption. |
| `Frame.local` | — | Layer providing the local executor for arrays, effects and streams. |

## Errors and adapters

Error constructors live on `Frame`. The `_tag` remains the short name, as in `Effect.catchTag("InvalidPlan", recover)`. [Handle failures](/foldy/docs/results.md) · [Build an adapter](/foldy/docs/adapters.md) · [executor-errors.ts](/foldy/docs/examples/frame/executor-errors.md)

| Type or constructor | What to inspect |
| --- | --- |
| `Frame.Failure` | Union of the execution failures below. Source failures retain their own types. |
| `Frame.InvalidPlan` | `message` describes a malformed query or option. |
| `Frame.DataViolation` | `rule` and `message` identify a data constraint that failed. |
| `Frame.UnsupportedOperation` | The executor cannot perform `operation`. |
| `Frame.ExportDenied` | `message` explains an export restriction. |
| `Frame.OutputLimitExceeded` | The full result exceeded `maxRows`. |
| `Frame.ExecutionFailed` | `cause` contains the underlying executor failure. |
| `Frame.ExpiredMaterialization` | The snapshot’s scope has closed. |
| `Frame.TargetExists` | The chosen output `path` already exists. |

`Frame.Executor` comes from `@foldy/frame`. Import low-level plan contracts (`Plan`, `Output`, `SeriesPlan`) and source helpers from `@foldy/frame/adapter`. [executors.ts](/foldy/docs/examples/frame/executors.md)

| Symbol | Contract |
| --- | --- |
| `Frame.Executor` | Plan execution service. Supply `Frame.local`, a Polars layer or your own `Frame.ExecutorService`. |
| `Frame.ExecutorService` | The operations implemented by an executor. |
| `Frame.Executor.make` | Provide `check` and `execute`. Omitted operations fail with `UnsupportedOperation`. |
| `Frame.Executor.of` | Check the full `Frame.ExecutorService` implementation against the service type. |
| `external` | `{ kind, location, columns }` describes a trusted source for executors that support its `kind`. |
| `decodedStream` | `(rows, schema?)` accepts a stream of already decoded rows. The optional schema AST supplies column metadata. |

[Why a record shop? Introduction to the Side B course](/foldy/docs/side-b.md)

## Full contracts

[`Quality.profile`](/foldy/docs/reference/quality/Quality.profile.md) · [`Quality.assess`](/foldy/docs/reference/quality/Quality.assess.md) · [`Quality.diff`](/foldy/docs/reference/quality/Quality.diff.md) · [`Quality.enforce`](/foldy/docs/reference/quality/Quality.enforce.md) · [`QualityRejected`](/foldy/docs/reference/quality/QualityRejected.md) · [`Source.csv`](/foldy/docs/reference/io/Source.csv.md) · [`Source.jsonl`](/foldy/docs/reference/io/Source.jsonl.md) · [`Destination.csv`](/foldy/docs/reference/io/Destination.csv.md) · [`Destination.jsonl`](/foldy/docs/reference/io/Destination.jsonl.md) · [`isLocalFilePath`](/foldy/docs/reference/io/isLocalFilePath.md) · [`Parquet.scan`](/foldy/docs/reference/io/Parquet.scan.md) · [`Parquet.target`](/foldy/docs/reference/io/Parquet.target.md) · [`parquetKind`](/foldy/docs/reference/io/files/parquetKind.md) · [`NodeFiles.layerFileSystem`](/foldy/docs/reference/io/node/NodeFiles.layerFileSystem.md) · [`NodeFiles.layerWriter`](/foldy/docs/reference/io/node/NodeFiles.layerWriter.md) · [`NodeFiles.layer`](/foldy/docs/reference/io/node/NodeFiles.layer.md) · [`FileWriter`](/foldy/docs/reference/io/FileWriter.md) · [`FileWriter.layer`](/foldy/docs/reference/io/FileWriter.layer.md) · [`FileWriter.sink`](/foldy/docs/reference/io/FileWriter.sink.md) · [`SourceError`](/foldy/docs/reference/io/SourceError.md) · [`RecordError`](/foldy/docs/reference/io/RecordError.md) · [`WriteError`](/foldy/docs/reference/io/WriteError.md) · [`Polars.layerReadOnly`](/foldy/docs/reference/polars/Polars.layerReadOnly.md) · [`Polars.layer`](/foldy/docs/reference/polars/Polars.layer.md) · [`Polars.layerWithoutDependencies`](/foldy/docs/reference/polars/Polars.layerWithoutDependencies.md) · [`Frame.fromRows`](/foldy/docs/reference/frame/Frame.fromRows.md) · [`Frame.fromEffect`](/foldy/docs/reference/frame/Frame.fromEffect.md) · [`Frame.fromStream`](/foldy/docs/reference/frame/Frame.fromStream.md) · [`Frame.vary`](/foldy/docs/reference/frame/Frame.vary.md) · [`Frame.Row`](/foldy/docs/reference/frame/Frame.Row.md) · [`Frame.Error`](/foldy/docs/reference/frame/Frame.Error.md) · [`Frame.Services`](/foldy/docs/reference/frame/Frame.Services.md) · [`Frame.Transform`](/foldy/docs/reference/frame/Frame.Transform.md) · [`Frame.where`](/foldy/docs/reference/frame/Frame.where.md) · [`Frame.Filter`](/foldy/docs/reference/frame/Frame.Filter.md) · [`Frame.requireValues`](/foldy/docs/reference/frame/Frame.requireValues.md) · [`Frame.orderBy`](/foldy/docs/reference/frame/Frame.orderBy.md) · [`Frame.slice`](/foldy/docs/reference/frame/Frame.slice.md) · [`Frame.takeAt`](/foldy/docs/reference/frame/Frame.takeAt.md) · [`Frame.indexBy`](/foldy/docs/reference/frame/Frame.indexBy.md) · [`Frame.dropDuplicates`](/foldy/docs/reference/frame/Frame.dropDuplicates.md) · [`Frame.distinct`](/foldy/docs/reference/frame/Frame.distinct.md) · [`Frame.limit`](/foldy/docs/reference/frame/Frame.limit.md) · [`Frame.select`](/foldy/docs/reference/frame/Frame.select.md) · [`Frame.update`](/foldy/docs/reference/frame/Frame.update.md) · [`Frame.derive`](/foldy/docs/reference/frame/Frame.derive.md) · [`Frame.Fields`](/foldy/docs/reference/frame/Frame.Fields.md) · [`Frame.Expr`](/foldy/docs/reference/frame/Frame.Expr.md) · [`Frame.ExprPhase`](/foldy/docs/reference/frame/Frame.ExprPhase.md) · [`Frame.SortKey`](/foldy/docs/reference/frame/Frame.SortKey.md) · [`Frame.literal`](/foldy/docs/reference/frame/Frame.literal.md) · [`Frame.ifElse`](/foldy/docs/reference/frame/Frame.ifElse.md) · [`Frame.ratio`](/foldy/docs/reference/frame/Frame.ratio.md) · [`Frame.withArithmetic`](/foldy/docs/reference/frame/Frame.withArithmetic.md) · [`Text.trim`](/foldy/docs/reference/frame/Text.trim.md) · [`Text.upper`](/foldy/docs/reference/frame/Text.upper.md) · [`Text.lower`](/foldy/docs/reference/frame/Text.lower.md) · [`Num.abs`](/foldy/docs/reference/frame/Num.abs.md) · [`Time.parseDate`](/foldy/docs/reference/frame/Time.parseDate.md) · [`Time.parseInstant`](/foldy/docs/reference/frame/Time.parseInstant.md) · [`Time.localDate`](/foldy/docs/reference/frame/Time.localDate.md) · [`Selection.withOptics`](/foldy/docs/reference/frame/selection/Selection.withOptics.md) · [`Selection.where`](/foldy/docs/reference/frame/selection/Selection.where.md) · [`condition.select`](/foldy/docs/reference/frame/selection/condition.select.md) · [`Selection.slice`](/foldy/docs/reference/frame/selection/Selection.slice.md) · [`Selection.takeAt`](/foldy/docs/reference/frame/selection/Selection.takeAt.md) · [`Selection`](/foldy/docs/reference/frame/selection/Selection.md) · [`Frame.field`](/foldy/docs/reference/frame/Frame.field.md) · [`Frame.Field`](/foldy/docs/reference/frame/Frame.Field-type.md) · [`field.name`](/foldy/docs/reference/frame/field.name.md) · [`field.read`](/foldy/docs/reference/frame/field.read.md) · [`field.lens`](/foldy/docs/reference/frame/field.lens.md) · [`field.over`](/foldy/docs/reference/frame/field.over.md) · [`field.when`](/foldy/docs/reference/frame/field.when.md) · [`Frame.FieldSelection`](/foldy/docs/reference/frame/Frame.FieldSelection.md) · [`selection.over`](/foldy/docs/reference/frame/selection.over.md) · [`Frame.FieldUpdate`](/foldy/docs/reference/frame/Frame.FieldUpdate.md) · [`expr.eq`](/foldy/docs/reference/frame/expr.eq.md) · [`expr.isIn`](/foldy/docs/reference/frame/expr.isIn.md) · [`expr.lt`](/foldy/docs/reference/frame/expr.lt.md) · [`expr.lte`](/foldy/docs/reference/frame/expr.lte.md) · [`expr.gt`](/foldy/docs/reference/frame/expr.gt.md) · [`expr.gte`](/foldy/docs/reference/frame/expr.gte.md) · [`expr.and`](/foldy/docs/reference/frame/expr.and.md) · [`expr.or`](/foldy/docs/reference/frame/expr.or.md) · [`expr.isNull`](/foldy/docs/reference/frame/expr.isNull.md) · [`expr.isNotNull`](/foldy/docs/reference/frame/expr.isNotNull.md) · [`expr.fillNull`](/foldy/docs/reference/frame/expr.fillNull.md) · [`expr.add`](/foldy/docs/reference/frame/expr.add.md) · [`expr.sub`](/foldy/docs/reference/frame/expr.sub.md) · [`expr.mul`](/foldy/docs/reference/frame/expr.mul.md) · [`expr.div`](/foldy/docs/reference/frame/expr.div.md) · [`expr.asString`](/foldy/docs/reference/frame/expr.asString.md) · [`expr.toFloat64`](/foldy/docs/reference/frame/expr.toFloat64.md) · [`expr.sqrt`](/foldy/docs/reference/frame/expr.sqrt.md) · [`expr.log`](/foldy/docs/reference/frame/expr.log.md) · [`expr.exp`](/foldy/docs/reference/frame/expr.exp.md) · [`expr.asc`](/foldy/docs/reference/frame/expr.asc.md) · [`expr.desc`](/foldy/docs/reference/frame/expr.desc.md) · [`Frame.groupBy`](/foldy/docs/reference/frame/Frame.groupBy.md) · [`Frame.Grouped`](/foldy/docs/reference/frame/Frame.Grouped.md) · [`Frame.summarize`](/foldy/docs/reference/frame/Frame.summarize.md) · [`Frame.window`](/foldy/docs/reference/frame/Frame.window.md) · [`Frame.count`](/foldy/docs/reference/frame/Frame.count.md) · [`Frame.countWhere`](/foldy/docs/reference/frame/Frame.countWhere.md) · [`Frame.nUnique`](/foldy/docs/reference/frame/Frame.nUnique.md) · [`Frame.share`](/foldy/docs/reference/frame/Frame.share.md) · [`Frame.sum`](/foldy/docs/reference/frame/Frame.sum.md) · [`Frame.mean`](/foldy/docs/reference/frame/Frame.mean.md) · [`Frame.min`](/foldy/docs/reference/frame/Frame.min.md) · [`Frame.max`](/foldy/docs/reference/frame/Frame.max.md) · [`Frame.weightedMean`](/foldy/docs/reference/frame/Frame.weightedMean.md) · [`Frame.variance`](/foldy/docs/reference/frame/Frame.variance.md) · [`Frame.stdDev`](/foldy/docs/reference/frame/Frame.stdDev.md) · [`Frame.covariance`](/foldy/docs/reference/frame/Frame.covariance.md) · [`Frame.correlation`](/foldy/docs/reference/frame/Frame.correlation.md) · [`Frame.VarianceOptions`](/foldy/docs/reference/frame/Frame.VarianceOptions.md) · [`Frame.series`](/foldy/docs/reference/frame/Frame.series.md) · [`Frame.fromValues`](/foldy/docs/reference/frame/Frame.fromValues.md) · [`Frame.Series`](/foldy/docs/reference/frame/Frame.Series-type.md) · [`Frame.quantile`](/foldy/docs/reference/frame/Frame.quantile.md) · [`Frame.QuantileOptions`](/foldy/docs/reference/frame/Frame.QuantileOptions.md) · [`Frame.join`](/foldy/docs/reference/frame/Frame.join.md) · [`Frame.JoinCardinality`](/foldy/docs/reference/frame/Frame.JoinCardinality.md) · [`Frame.concat`](/foldy/docs/reference/frame/Frame.concat.md) · [`Frame.diff`](/foldy/docs/reference/frame/Frame.diff.md) · [`Frame.DiffRow`](/foldy/docs/reference/frame/Frame.DiffRow.md) · [`Frame.pivot`](/foldy/docs/reference/frame/Frame.pivot.md) · [`Frame.unpivot`](/foldy/docs/reference/frame/Frame.unpivot.md) · [`Frame.explain`](/foldy/docs/reference/frame/Frame.explain.md) · [`Frame.PlanView`](/foldy/docs/reference/frame/Frame.PlanView.md) · [`Frame.PlanNodeView`](/foldy/docs/reference/frame/Frame.PlanNodeView.md) · [`Frame.check`](/foldy/docs/reference/frame/Frame.check.md) · [`Frame.collect`](/foldy/docs/reference/frame/Frame.collect.md) · [`Frame.preview`](/foldy/docs/reference/frame/Frame.preview.md) · [`Frame.CollectOptions`](/foldy/docs/reference/frame/Frame.CollectOptions.md) · [`Frame.PreviewOptions`](/foldy/docs/reference/frame/Frame.PreviewOptions.md) · [`Frame.stream`](/foldy/docs/reference/frame/Frame.stream.md) · [`Frame.run`](/foldy/docs/reference/frame/Frame.run.md) · [`Frame.write`](/foldy/docs/reference/frame/Frame.write.md) · [`Frame.fileTarget`](/foldy/docs/reference/frame/Frame.fileTarget.md) · [`Frame.Target`](/foldy/docs/reference/frame/Frame.Target.md) · [`Frame.materialize`](/foldy/docs/reference/frame/Frame.materialize.md) · [`Frame.Materialized`](/foldy/docs/reference/frame/Frame.Materialized.md) · [`Frame.withMaterialized`](/foldy/docs/reference/frame/Frame.withMaterialized.md) · [`Frame.local`](/foldy/docs/reference/frame/Frame.local.md) · [`Frame.Failure`](/foldy/docs/reference/frame/Frame.Failure.md) · [`Frame.InvalidPlan`](/foldy/docs/reference/frame/Frame.InvalidPlan.md) · [`Frame.DataViolation`](/foldy/docs/reference/frame/Frame.DataViolation.md) · [`Frame.UnsupportedOperation`](/foldy/docs/reference/frame/Frame.UnsupportedOperation.md) · [`Frame.ExportDenied`](/foldy/docs/reference/frame/Frame.ExportDenied.md) · [`Frame.OutputLimitExceeded`](/foldy/docs/reference/frame/Frame.OutputLimitExceeded.md) · [`Frame.ExecutionFailed`](/foldy/docs/reference/frame/Frame.ExecutionFailed.md) · [`Frame.ExpiredMaterialization`](/foldy/docs/reference/frame/Frame.ExpiredMaterialization.md) · [`Frame.TargetExists`](/foldy/docs/reference/frame/Frame.TargetExists.md) · [`Frame.Executor`](/foldy/docs/reference/frame/Frame.Executor.md) · [`Frame.ExecutorService`](/foldy/docs/reference/frame/Frame.ExecutorService.md) · [`Frame.Executor.make`](/foldy/docs/reference/frame/Frame.Executor.make.md) · [`Frame.Executor.of`](/foldy/docs/reference/frame/Frame.Executor.of.md) · [`external`](/foldy/docs/reference/frame/adapter/external.md) · [`decodedStream`](/foldy/docs/reference/frame/adapter/decodedStream.md)
