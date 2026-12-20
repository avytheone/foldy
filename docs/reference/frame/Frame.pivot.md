# Frame.pivot

`@foldy/frame` · function

Turn the declared string categories into columns. Keep one row per observed index, filling only absent cells.

```ts
import { Frame } from "@foldy/frame"
```

```text
Frame.pivot(plan, options)
plan.pipe(Frame.pivot(options))
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

### In a pipe

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const data = Frame.fromRows([{ id: 1, slot: "am", n: null }])
const plan = data.pipe(Frame.pivot({
  index: ["id"], columns: "slot", values: "n",
  levels: ["am", "pm"], fill: 0,
}))

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

### Direct call

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const data = Frame.fromRows([{ id: 1, slot: "am", n: null }])
const plan = Frame.pivot(data, {
  index: ["id"], columns: "slot", values: "n",
  levels: ["am", "pm"], fill: 0,
})

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

### Expected output of either program

```json
[{"id":1,"am":null,"pm":0}]
```

## Behavior

List identifying fields in `index`. An empty list makes one group if there are rows. `columns` names the category field, `values` the measurement. The nonempty tuple `levels` determines output keys. Their types combine the measurement and the required `fill` literal. A recorded null stays null even with a fill of zero.

Local execution buffers groups. Duplicate cells give `duplicate-pivot-cell`. Summarize them first. Unknown or missing categories give `unknown-pivot-category`. Repeated output names fail with `Frame.InvalidPlan`. Empty input yields no rows. Polars does not support this step.

## TypeScript

Overload 1

```ts
<const I extends ReadonlyArray<string>, C extends string, V extends string, const L extends NonEmpty<string>, const F extends Literal>(options: Pivot<I, C, V, L, F>): <A extends PivotInput<I[number], C, V>, E, R>(self: Frame<A, E, R>) => Frame<PivotRow<A, I[number], L[number], A[V] | F>, E, R>
```

Overload 2

```ts
<const I extends ReadonlyArray<string>, C extends string, V extends string, const L extends NonEmpty<string>, const F extends Literal, A extends PivotInput<I[number], C, V>, E, R>(self: Frame<A, E, R>, options: Pivot<I, C, V, L, F>): Frame<PivotRow<A, I[number], L[number], A[V] | F>, E, R>
```

### Supporting types

```ts
type NonEmpty<A> = readonly [
    A,
    ...ReadonlyArray<A>
];
```

```ts
type Pivot<I, C, V, L, F> = {
    readonly index: I;
    readonly columns: C;
    readonly values: V;
    readonly levels: L;
    readonly fill: F;
};
```

```ts
type PivotInput<I extends string, C extends string, V extends string> = Record<I | C | V, unknown> & Record<C, string | null>;
```

```ts
type PivotRow<A, I extends keyof A, L extends string, Value> = Merge<Pick<A, I>, Readonly<Record<L, Value>>>;
```

```ts
type Merge<A, B> = Simplify<Omit<A, keyof B> & B>;
```

```ts
type Simplify<A> = {
    [K in keyof A]: A[K];
};
```

### Other import paths

- `import type { pivot } from "@foldy/frame/adapter"` · `typeof pivot`

## Troubleshooting

- [`unknown-pivot-category`](/foldy/docs/troubleshooting/#unknown-pivot-category) — `Frame.pivot` encountered a category outside the declared set. Map it explicitly or revise the output columns.
- [`duplicate-pivot-cell`](/foldy/docs/troubleshooting/#duplicate-pivot-cell) — Several values target one output cell. Add a key or aggregate them before `Frame.pivot`.

## See also

- [Pivot and unpivot](/foldy/docs/reshape.md)

- [Separate web and shop sales](/foldy/docs/examples/frame/pivot.md)

[`Frame.unpivot`](/foldy/docs/reference/frame/Frame.unpivot.md) · [`Frame.groupBy`](/foldy/docs/reference/frame/Frame.groupBy.md) · [`Frame.summarize`](/foldy/docs/reference/frame/Frame.summarize.md) · [`Literal`](/foldy/docs/reference/frame/adapter/Literal.md) · [`Frame`](/foldy/docs/reference/frame/Frame.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/reshape.ts#L15)
