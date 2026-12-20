# API reference

Find a Foldy type, method or error by name. Each section links to a guide and a runnable TypeScript example.

<!-- interactive:api-search -->

Choosing an operation? Look at one row. A [filter](start.md) decides whether to keep it. A [field optic](optics.md) lets you name a field and reuse it across queries. For one result per group of rows, use an [aggregate](aggregation.md). For a group result alongside every original row, try a [window](window.md).

| Import | Explore |
| --- | --- |
| [`@foldy/frame`](#frame-inputs) | [Queries](#rows-columns-and-expressions), [aggregates](#groups-and-series), [joins](#combine-and-reshape) and [execution](#execute-and-inspect) |
| [`@foldy/io`](#csv-and-json-lines) | CSV, JSON Lines, byte streams, [Parquet declarations](#parquet) and [file services](#file-services) |
| [`@foldy/polars`](#polars-executor) | Executor layers for native Parquet queries and writes |
| [`@foldy/quality`](#profiles-and-acceptance-rules) | Column profiles, acceptance rules and rejection |
| [`@foldy/stats`](../../stats/docs/stats-api.md) | [Model classes](#model-classes), [distributions](../../stats/docs/stats-api.md#distribution-constructors), [tests](../../stats/docs/stats-api.md#tests-and-intervals) and [diagnostics](../../stats/docs/stats-api.md#diagnostics-and-principal-components) |
| [`@foldy/forecast`](../../forecast/docs/forecast-api.md) | [Time series](../../forecast/docs/README.md), [smoothing](../../forecast/docs/smoothing.md), [ARIMA](../../forecast/docs/arima.md) and [backtesting](../../forecast/docs/backtesting.md) |
| [`effect/reactivity`](#reactive-queries) | Connect queries and predictions to Effect Atom |

## Profiles and acceptance rules

[Measure a batch](../../quality/docs/README.md) · [profile.ts](../../quality/examples/profile.ts)

| Operation | Result |
| --- | --- |
| `Quality.profile` | Run one summary over explicit scalar fields. Use `Quality.profile(rows, "sku")` or `rows.pipe(Quality.profile("sku"))`. |
| `Quality.assess` | Evaluate row count, required values, uniqueness and maximum missing rates. Collect every violation. |
| `Quality.diff` | Compare matching profiles. Subtract the earlier counts and fractions from the later ones. |
| `Quality.enforce` | Succeed with `void` or fail with `QualityRejected` using the existing report. |
| `QualityRejected` | Typed error carrying the rejected `report`. |

## Model classes

Declare `class Sales extends Stats.Ols(id, options) {}` for linear regression. Use `Stats.Glm` for probabilities and counts or `Stats.Pca` for principal components. `Sales` and `Profile` are names you choose. [Constructor options](../../stats/docs/stats-api.md#model-declarations) · [Model guide](../../stats/docs/models.md) · [sales.ts](../../stats/examples/sales.ts)

| Member | Input | Result |
| --- | --- | --- |
| `Sales.fit` | `history` | Effect yielding an independent fit. Requires `requires` and `trainOnly` columns. Also `history.pipe(Sales.fit)` or `Stats.fit(history, Sales)`. |
| `Sales.predict` | `next` | Effect reading `Sales.Current` and returning a lazy frame. Only `requires` columns are needed. |
| `model.predict` | `next` | Lazy frame from an explicit fit. Adds `as`, default `prediction`. Run with `Frame.collect`. For [time series](../../forecast/docs/forecast-api.md#Demand.predict) the call takes a horizon and returns an Effect. |
| `Sales.Current` | — | Service for the active fit. Provide `Layer.effect(Sales.Current, Sales.fit(history))` or `Layer.succeed(Sales.Current, model)`. |
| `Sales.Fitted` | — | Versioned Effect Schema codec. `Schema.fromJsonString(Sales.Fitted)` saves and restores a fit with the same declaration. |
| `Profile.fit` | `history` | Effect yielding a PCA fit. Training requires complete features and a unique `rowOrder` key. |
| `Profile.Current` | — | Service supplying a PCA fit to `Profile.project`. |
| `Profile.Fitted` | — | Effect Schema codec for persisting and restoring a PCA fit. |
| `Profile.project` | `next` | Effect reading `Profile.Current` to add all declared PCA axes to a lazy frame. |
| `model.project` | `next` | Lazy projection from an explicit PCA fit. [release-profile.ts](../../stats/examples/release-profile.ts) |

## Reactive queries

Import `Atom`, `AtomRegistry` and `Reactivity` from `effect/reactivity`. Share the runtime between reads and writes. Keep the model layer alive while changing inputs. [Effect Atom](reactivity.md) · [what-if.ts](../../stats/examples/what-if.ts) · [live-stock.ts](../examples/live-stock.ts)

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

Import from `@foldy/io`. Use a local path, `{ name, bytes }` for input or `{ name, sink }` for output. Both formats use UTF-8. `maxRecordBytes` defaults to 1 MiB per input record. [CSV](../../io/docs/csv.md) · [JSON Lines](../../io/docs/README.md) · [Writing](../../io/docs/destinations.md) · [bytes.ts](../../io/examples/bytes.ts)

| Symbol | Input | Result |
| --- | --- | --- |
| `Source.csv` | `input, { schema, header?: true, delimiter?, maxRecordBytes? }` | Lazy frame. A header names the fields. Decode cells from strings. |
| `Source.jsonl` | `input, { schema, missingField?: "reject", maxRecordBytes? }` | Lazy frame. Decode one object per line. |
| `Destination.csv` | `output, { schema, columns, delimiter?, mode? }` | Sink for `Frame.run`. Write a header and string cells in `columns` order. Use `mode` only for a file path. |
| `Destination.jsonl` | `output, { schema, mode? }` | Row sink for `Frame.run`. Encode one object per line. Use `mode` only for a file path. |
| `isLocalFilePath` | `value` | Check local path syntax without opening a file. |

## Parquet

Import `Parquet` from `@foldy/io`. Build a plan without a driver and provide an executor when you run it. [Plan a query](../../io/docs/parquet.md) · [parquet.ts](../../io/examples/parquet.ts)

| Member | Contract |
| --- | --- |
| `Parquet.scan` | `Parquet.scan<Row>(path, { id: true, … })` → `Frame<Row>` over one trusted local file. Declare every field of `Row` with its physical type and nullability. |
| `Parquet.target` | `(path, { mode }?)` → native target for `Frame.write`. Defaults to `"create"`. Use `"replace"` to overwrite. |
| `parquetKind` | Source kind `"file.parquet"` for [executor authors](adapters.md). Import from `@foldy/io/files`, which also exports `Parquet`, `FileWriter` and `isLocalFilePath`. |

## File services

`NodeFiles` comes from `@foldy/io/node`. Pair the appropriate layer with `Frame.local`. `FileWriter` and the error types come from `@foldy/io`. [Layers](layers.md) · [convert.ts](../../io/examples/convert.ts)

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

Import `Polars` from `@foldy/polars`. Use `Frame.check` to verify supported operations before reading. [Supported queries](../../polars/docs/README.md) · [parquet-report.ts](../../polars/examples/parquet-report.ts) · [write-parquet.ts](../../polars/examples/write-parquet.ts)

| Member | Contract |
| --- | --- |
| `Polars.layerReadOnly` | Executor for reads. Native writes fail with `ExportDenied`. |
| `Polars.layer` | Executor with native writes through `NodeFiles.layerWriter`. |
| `Polars.layerWithoutDependencies` | Supply your own `FileWriter` for staging and publication. |

## Frame inputs

Use `import { Frame } from "@foldy/frame"` for queries, expressions, aggregates and types. A lazy `Frame<A, E, R>` carries row type `A`, source errors `E` and services `R`. Most transformations accept the frame first or return a function for `pipe`. [First query](start.md) · [Types and layers](layers.md) · [shelf.ts](../examples/shelf.ts)

| Symbol | Input | Result |
| --- | --- | --- |
| `Frame.fromRows` | `rows, { schema }?` | Lazy `Frame` over an array. A row schema decodes the whole array at execution. |
| `Frame.fromEffect` | `read, { schema }?` | Repeat the read on each run. Provide a row schema for unknown input. |
| `Frame.fromStream` | `stream, { schema }?` | Subscribe at execution. Decode requested records individually. |
| `Frame.vary` | `base, lens, values` | Build one local row per value immediately, in order. Each starts from the original record. Accepts any total Effect lens. [Scenarios](optics.md) |
| `Frame.Row` | `T` | Row type of frame `T`. |
| `Frame.Error` | `T` | Source failures before execution. |
| `Frame.Services` | `T` | Services required by the source. |
| `Frame.Transform` | `A, B` | Reusable transformation from rows `A` to `B` preserving `E` and `R`. |

## Rows, columns and expressions

[Write queries](queries.md) · [catalog.ts](../examples/catalog.ts) · [indexing.ts](../examples/indexing.ts)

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

Import `Text`, `Num` and `Time` from `@foldy/frame`. [Parse and check timestamps](expressions.md) · [preparation.ts](../examples/preparation.ts)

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

[Choose rows or change prices](optics.md) · [optics.ts](../examples/optics.ts)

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

Here `expr` is a column such as `$.price` or a computed expression. [Arithmetic and domains](arithmetic.md) · [royalties.ts](../examples/royalties.ts)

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

[Aggregate rows](aggregation.md) · [Window functions](window.md) · [groups.ts](../examples/groups.ts) · [quantile.ts](../examples/quantile.ts)

| Symbol | Input | Result |
| --- | --- | --- |
| `Frame.groupBy` | `$ => ({ key: $.id })` | A `Frame.Grouped` query awaiting a summary. |
| `Frame.Grouped` | `A, K, E, R` | The row type `A` and grouping keys `K`. Call `Frame.summarize` before reading the result. |
| `Frame.summarize` | `build` | One row per group or one global row. Use aggregates such as `Frame.sum` and `Frame.count`. |
| `Frame.window` | `{ partitionBy, derive, … }` | With `orderBy` use `lag`, `lead`, `rowNumber`, `forwardFill` or `backwardFill`. For `max` use `frame: "whole-partition"`. [Offsets and gaps](../examples/ordered-window.ts) · [Neighbors](../examples/window.ts) |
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

[Combine tables](combine.md) · [Change shape](reshape.md) · [join.ts](../examples/join.ts) · [pivot.ts](../examples/pivot.ts)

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

[Plans and snapshots](execution.md) · [Result types](results.md) · [snapshot.ts](../examples/snapshot.ts) · [stream.ts](../examples/stream.ts)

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

Error constructors live on `Frame`. The `_tag` remains the short name, as in `Effect.catchTag("InvalidPlan", recover)`. [Handle failures](results.md) · [Build an adapter](adapters.md) · [executor-errors.ts](../examples/executor-errors.ts)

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

`Frame.Executor` comes from `@foldy/frame`. Import low-level plan contracts (`Plan`, `Output`, `SeriesPlan`) and source helpers from `@foldy/frame/adapter`. [executors.ts](../examples/executors.ts)

| Symbol | Contract |
| --- | --- |
| `Frame.Executor` | Plan execution service. Supply `Frame.local`, a Polars layer or your own `Frame.ExecutorService`. |
| `Frame.ExecutorService` | The operations implemented by an executor. |
| `Frame.Executor.make` | Provide `check` and `execute`. Omitted operations fail with `UnsupportedOperation`. |
| `Frame.Executor.of` | Check the full `Frame.ExecutorService` implementation against the service type. |
| `external` | `{ kind, location, columns }` describes a trusted source for executors that support its `kind`. |
| `decodedStream` | `(rows, schema?)` accepts a stream of already decoded rows. The optional schema AST supplies column metadata. |

[Why a record shop? Introduction to the Side B course](side-b.md)
