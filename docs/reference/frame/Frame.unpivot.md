# Frame.unpivot

`@foldy/frame` · function

Turn selected columns into name and value pairs in the supplied order, retaining the other fields.

```ts
import { Frame } from "@foldy/frame"
```

```text
Frame.unpivot(plan, options)
plan.pipe(Frame.unpivot(options))
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

### In a pipe

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const data = Frame.fromRows([{ id: 1, am: null, pm: 0 }])
const plan = data.pipe(Frame.unpivot({
  columns: ["am", "pm"], namesTo: "slot", valuesTo: "n",
}))

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

### Direct call

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const data = Frame.fromRows([{ id: 1, am: null, pm: 0 }])
const plan = Frame.unpivot(data, {
  columns: ["am", "pm"], namesTo: "slot", valuesTo: "n",
})

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

### Expected output of either program

```json
[{"id":1,"slot":"am","n":null},{"id":1,"slot":"pm","n":0}]
```

## Behavior

Supply a nonempty `columns` list. `namesTo` gets a union of those names. `valuesTo` gets a union of their types. Each input row yields one row per named column, including null values. Empty input yields no rows. Local execution can emit incrementally. Polars rejects this step.

Choose different nonempty output names that do not overwrite retained columns. A collision gives `Frame.InvalidPlan`. With an unknown schema a collision can surface only when a row is read.

## TypeScript

Overload 1

```ts
<const C extends NonEmpty<string>, N extends string, V extends string>(options: Unpivot<C, N, V>): <A extends Record<C[number], unknown>, E, R>(self: Frame<A, E, R>) => Frame<UnpivotRow<A, C[number], N, V>, E, R>
```

Overload 2

```ts
<const C extends NonEmpty<string>, N extends string, V extends string, A extends Record<C[number], unknown>, E, R>(self: Frame<A, E, R>, options: Unpivot<C, N, V>): Frame<UnpivotRow<A, C[number], N, V>, E, R>
```

### Supporting types

```ts
type NonEmpty<A> = readonly [
    A,
    ...ReadonlyArray<A>
];
```

```ts
type Unpivot<C, N, V> = {
    readonly columns: C;
    readonly namesTo: N;
    readonly valuesTo: V;
};
```

```ts
type UnpivotRow<A, C extends keyof A, N extends string, V extends string> = Merge<Omit<A, C>, Readonly<Record<N, C> & Record<V, A[C]>>>;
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

- `import type { unpivot } from "@foldy/frame/adapter"` · `typeof unpivot`

## See also

- [Pivot and unpivot](/foldy/docs/reshape.md)

- [Separate web and shop sales](/foldy/docs/examples/frame/pivot.md)

[`Frame.pivot`](/foldy/docs/reference/frame/Frame.pivot.md) · [`Frame.select`](/foldy/docs/reference/frame/Frame.select.md) · [`Frame`](/foldy/docs/reference/frame/Frame.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/reshape.ts#L36)
