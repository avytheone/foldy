# Concepts

Follow a row from its source to a result. See how each step changes the type, how plans run and when errors surface.

## The shape of a query

- [Why Foldy?](/foldy/docs/why-foldy.md) — Choose packages for a report and trace one number back to its source.
- [Thinking in Frames](/foldy/docs/thinking-in-frames.md) — Follow a bus delay through a filter, a computed column and a group summary.
- [Rows, columns and schemas](/foldy/docs/rows-and-schemas.md) — Where a row type comes from and what a schema can verify at runtime.
- [Expressions](/foldy/docs/expressions.md) — Read columns, handle missing values, clean text and assign instants to local days.
- [What does one row represent?](/foldy/docs/query-shape.md) — Why a summary reduces a group and a window keeps its rows.
- [Follow the type through a query](/foldy/docs/type-inference.md) — Read the inferred row, error and service types after each step.

## Running a plan

- [From a plan to a result](/foldy/docs/execution-model.md) — What happens when you explain, check and run the same plan twice.
- [Errors and requirements in Effect](/foldy/docs/effect-and-errors.md) — How the application supplies services and recovers from a specific failure.
- [Streams and snapshots](/foldy/docs/streams-and-snapshots.md) — When reads share data, when they start over and who releases resources.

## From data to a decision

- [Which observations count?](/foldy/docs/statistical-computations.md) — How the choice of a denominator changes the meaning of an estimate.
- [Statistical models](/foldy/docs/statistical-models.md) — Separate the declaration, learned parameters and prediction input.
- [When does a report refresh?](/foldy/docs/reactive-lifecycle.md) — The lifetime of a subscription, a displayed value and a fitted model.

## Working across systems

- [Extending a query](/foldy/docs/extensions.md) — Where to place a reusable calculation or a new data source.
- [Coming from pandas, Polars or SQL](/foldy/docs/other-dataframes.md) — Translate familiar operations and check changes in key and null semantics.
