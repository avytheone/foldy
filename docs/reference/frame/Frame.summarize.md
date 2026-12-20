# Frame.summarize

`@foldy/frame` · function

Reduce a table to one row, or compute one row for each group. Each output field is a group expression.

```ts
import { Frame } from "@foldy/frame"
```

```text
Frame.summarize(plan, $ => ({ mean: Frame.mean($.x) }))
plan.pipe(Frame.summarize(() => ({ n: Frame.count() })))
```

Result `Frame<Summary<Keys, Projection>, E, R>`

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

### In a pipe

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const data = Frame.fromRows([{ x: null }, { x: null }])
const plan = data.pipe(
  Frame.summarize($ => ({
    rows: Frame.count(),
    known: Frame.countWhere($.x.isNotNull()),
    mean: Frame.mean($.x),
  })),
)

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

### Direct call

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const data = Frame.fromRows([{ x: null }, { x: null }])
const plan = Frame.summarize(data, $ => ({
  rows: Frame.count(),
  known: Frame.countWhere($.x.isNotNull()),
  mean: Frame.mean($.x),
}))

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

### Expected output of either program

```json
[{"rows":2,"known":0,"mean":null}]
```

## From rows to a value

Calling `Frame.mean($.x)` turns a row expression into a group expression. You can combine two group expressions, for example `Frame.sum($.sales).sub(Frame.sum($.cost))`. The bare field `$.x` cannot supply a single value for a group. Choose a reduction or include it in the keys.

Group keys are included automatically. Locally a summary column with the same name replaces the key, in both the output type and the data. Use distinct names to preserve the grouping and keep the query portable.

## Why a count beside the mean?

With no groups, even an empty input produces one row. `Frame.count` returns zero. `Frame.sum` and `Frame.mean` skip null, undefined and absent values and return null when no values remain. Count the known observations as well to distinguish an empty sample from a table of missing readings. A grouped empty input has no output rows.

## Limits and failures

The executor must finish reading before emitting a summary. Local sums and counts keep running state. Quantiles can retain observations. Nonfinite summands cause `Frame.DataViolation`. Polars supports a subset of aggregates and group arithmetic. Source errors and required services carry through.

## TypeScript

Overload 1

```ts
<A extends object, const P extends Projection<"group">>(build: Build<A, P>): <K extends object | null, E, R>(self: Query<A, K, E, R>) => Frame<Summary<K, P>, E, R>
```

Overload 2

```ts
<A extends object, K extends object | null, E, R, const P extends Projection<"group">>(self: Query<A, K, E, R>, build: Build<A, P>): Frame<Summary<K, P>, E, R>
```

### Supporting types

```ts
type Projection<P extends ExprPhase = "row"> = {
    readonly [column: string]: Expr<unknown, P>;
    readonly [column: symbol]: never;
};
```

```ts
type Build<A extends object, P> = (fields: Fields<A>) => P;
```

```ts
type Summary<K, P> = K extends object ? Omit<K, keyof P> & Values<P> : Values<P>;
```

```ts
type Values<P> = {
    readonly [K in keyof P]: ExprValue<P[K]>;
};
```

### Other import paths

- `import type { summarize } from "@foldy/frame/adapter"` · `typeof summarize`

## See also

- [Group requests and calculate a rate](/foldy/docs/group-report.md)

- [Should the catalog be loaded?](/foldy/docs/examples/quality/catalog.md)
- [How much will the order cost?](/foldy/docs/examples/frame/restock.md)
- [Clean up the catalog](/foldy/docs/examples/frame/catalog.md)

[`Frame.groupBy`](/foldy/docs/reference/frame/Frame.groupBy.md) · [`Frame.count`](/foldy/docs/reference/frame/Frame.count.md) · [`Frame.share`](/foldy/docs/reference/frame/Frame.share.md) · [`Frame.mean`](/foldy/docs/reference/frame/Frame.mean.md) · [`Frame.ratio`](/foldy/docs/reference/frame/Frame.ratio.md) · [`Frame.window`](/foldy/docs/reference/frame/Frame.window.md) · [`Frame.ExprPhase`](/foldy/docs/reference/frame/Frame.ExprPhase.md) · [`Frame.Expr`](/foldy/docs/reference/frame/Frame.Expr.md) · [`Frame.Fields`](/foldy/docs/reference/frame/Frame.Fields.md) · [`Query`](/foldy/docs/reference/frame/adapter/Query.md) · [`Frame`](/foldy/docs/reference/frame/Frame.md) · [`ExprValue`](/foldy/docs/reference/frame/adapter/ExprValue.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/frame.ts#L262)
