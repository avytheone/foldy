# Frame.series

`@foldy/frame` · function

Extract a lazy series from a field optic or row expression. The series carries the frame’s source errors and services.

```ts
import { Frame } from "@foldy/frame"
```

```text
Frame.series(plan, $ => $.x)
plan.pipe(Frame.series(field))
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

### In a pipe

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const data = Frame.fromRows([{ x: 4 }, { x: 0 }])
const median = data.pipe(
  Frame.series($ => $.x),
  Frame.quantile(0.5, { method: "nearestRank", empty: "null" }),
  Effect.provide(Frame.local),
)
console.log(JSON.stringify(await Effect.runPromise(median)))
```

### Direct call

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const data = Frame.fromRows([{ x: 4 }, { x: 0 }])
const median = Frame.series(data, $ => $.x).pipe(
  Frame.quantile(0.5, { method: "nearestRank", empty: "null" }),
  Effect.provide(Frame.local),
)
console.log(JSON.stringify(await Effect.runPromise(median)))
```

### Expected output of either program

```json
0
```

## Behavior

The value type is inferred from the expression. For a numeric series quantile normalize optional values to number or null. Use `Frame.local` for execution. Empty and all-null series give null.

## TypeScript

Overload 1

```ts
<A extends object, B>(column: (fields: Fields<A>) => Expr<B>): <E, R>(self: Frame<A, E, R>) => Series<B, E, R>
```

Overload 2

```ts
<A extends object, E, R, B>(self: Frame<A, E, R>, column: (fields: Fields<A>) => Expr<B>): Series<B, E, R>
```

Overload 3

```ts
<S extends object, K extends keyof S & string>(field: Field<S, K>): <A extends Pick<S, K>, E, R>(self: Frame<A, E, R>) => Series<A[K], E, R>
```

Overload 4

```ts
<S extends object, K extends keyof S & string, A extends Pick<S, K>, E, R>(self: Frame<A, E, R>, field: Field<S, K>): Series<A[K], E, R>
```

### Other import paths

- `import type { series } from "@foldy/frame/adapter"` · `typeof series`

## See also

- [Groups and quantiles](/foldy/docs/aggregation.md)

- [Allow a statistic, deny an export](/foldy/docs/examples/frame/executor-errors.md)

[`Frame.Series`](/foldy/docs/reference/frame/Frame.Series-type.md) · [`Frame.quantile`](/foldy/docs/reference/frame/Frame.quantile.md) · [`Frame.field`](/foldy/docs/reference/frame/Frame.field.md) · [`Frame.Fields`](/foldy/docs/reference/frame/Frame.Fields.md) · [`Frame.Expr`](/foldy/docs/reference/frame/Frame.Expr.md) · [`Frame`](/foldy/docs/reference/frame/Frame.md) · [`Frame.Field`](/foldy/docs/reference/frame/Frame.Field-type.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/frame.ts#L384)
