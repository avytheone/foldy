# Frame.groupBy

`@foldy/frame` · function

Choose what identifies a group. Follow the keys with a summary to get one row per observed combination.

```ts
import { Frame } from "@foldy/frame"
```

```text
Frame.groupBy(plan, $ => ({ region: $.region }))
plan.pipe(Frame.groupBy($ => ({ region: $.region })))
```

Result `Frame.Grouped<A, Keys, E, R>`

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

### In a pipe

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const readings = Frame.fromRows([
  { site: "B", x: 1 }, { site: "A", x: 3 }, { site: "B", x: 7 },
])
const plan = readings.pipe(
  Frame.groupBy($ => ({ sensor: $.site })),
  Frame.summarize($ => ({ peak: Frame.max($.x) })),
  Frame.orderBy($ => [$.sensor.asc()]),
)

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

### Direct call

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const readings = Frame.fromRows([
  { site: "B", x: 1 }, { site: "A", x: 3 }, { site: "B", x: 7 },
])
const plan = Frame.groupBy(readings, $ => ({ sensor: $.site })).pipe(
  Frame.summarize($ => ({ peak: Frame.max($.x) })),
  Frame.orderBy($ => [$.sensor.asc()]),
)

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

### Expected output of either program

```json
[{"sensor":"A","peak":3},{"sensor":"B","peak":7}]
```

## Name the key expressions

Each property in the builder result becomes a key. The value can be any row expression, including a comparison or a computed bucket. TypeScript infers the key names and types separately from the input row `A`. For two keys, each distinct pair gets its own aggregate state.

The next builder in `Frame.summarize` sees the original fields, including those omitted from the key. A grouped query cannot be collected directly. TypeScript rejects that call and the local executor reports `Frame.InvalidPlan` if the type check is bypassed.

## Behavior

A null key still forms a group. Normalize optional values with `expr.fillNull` before grouping if missing representations must coincide. Empty input has no groups, even with an empty key object. For a guaranteed summary row, omit `groupBy`.

This lazy step preserves `E` and `R`. Local execution keeps state for each key until the end of the input. Polars supports grouping on compatible Parquet expressions. Neither API promises a presentation order. Sort the summary with `Frame.orderBy`.

## TypeScript

Overload 1

```ts
<A extends object, const P extends Projection>(build: Build<A, P>): <E, R>(self: Frame<A, E, R>) => Grouped<A, Values<P>, E, R>
```

Overload 2

```ts
<A extends object, E, R, const P extends Projection>(self: Frame<A, E, R>, build: Build<A, P>): Grouped<A, Values<P>, E, R>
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
type Values<P> = {
    readonly [K in keyof P]: ExprValue<P[K]>;
};
```

### Other import paths

- `import type { groupBy } from "@foldy/frame/adapter"` · `typeof groupBy`

## See also

- [Group requests and calculate a rate](/foldy/docs/group-report.md)

- [Should the catalog be loaded?](/foldy/docs/examples/quality/catalog.md)
- [What share of sales came from members?](/foldy/docs/examples/frame/groups.md)
- [Separate web and shop sales](/foldy/docs/examples/frame/pivot.md)

[`Frame.summarize`](/foldy/docs/reference/frame/Frame.summarize.md) · [`Frame.Grouped`](/foldy/docs/reference/frame/Frame.Grouped.md) · [`Frame.distinct`](/foldy/docs/reference/frame/Frame.distinct.md) · [`Frame.window`](/foldy/docs/reference/frame/Frame.window.md) · [`Frame.ExprPhase`](/foldy/docs/reference/frame/Frame.ExprPhase.md) · [`Frame.Expr`](/foldy/docs/reference/frame/Frame.Expr.md) · [`Frame.Fields`](/foldy/docs/reference/frame/Frame.Fields.md) · [`Frame`](/foldy/docs/reference/frame/Frame.md) · [`ExprValue`](/foldy/docs/reference/frame/adapter/ExprValue.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/frame.ts#L250)
