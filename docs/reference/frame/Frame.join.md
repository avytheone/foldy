# Frame.join

`@foldy/frame` · function

Match rows on shared columns. Specify which keys must be unique so an unexpected duplicate cannot multiply your totals.

```ts
import { Frame } from "@foldy/frame"
```

```text
Frame.join(left, right, options)
left.pipe(Frame.join(right, options))
```

Result `Frame<JoinedRow, LeftError | RightError, LeftServices | RightServices>`

## Runnable example

[Set up the workspace](/foldy/docs/start.md). Save as `main.ts` at the root and run `bun main.ts`.

### In a pipe

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const left = Frame.fromRows([{ id: 1 }, { id: 2 }])
const right = Frame.fromRows([{ id: 1, city: "Lima" }])
const cardinality: Frame.JoinCardinality = "many-to-one"
const plan = left.pipe(Frame.join(right, {
  on: ["id"], how: "left", cardinality,
}))

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
const rows = await Effect.runPromise(read)
console.log(JSON.stringify(rows))
```

### Direct call

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const left = Frame.fromRows([{ id: 1 }, { id: 2 }])
const right = Frame.fromRows([{ id: 1, city: "Lima" }])
const cardinality: Frame.JoinCardinality = "many-to-one"
const plan = Frame.join(left, right, {
  on: ["id"], how: "left", cardinality,
})

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
const rows = await Effect.runPromise(read)
console.log(JSON.stringify(rows))
```

### Expected output of either program

```json
[{"id":1,"city":"Lima"},{"id":2,"city":null}]
```

## Keys and output columns

All three options are required. `on` is a nonempty list of distinct field names present on both sides. Match every component. TypeScript checks names. Normalize the field values yourself, since `1` and `"1"` are different keys. Rename overlapping non-key fields with `Frame.select` before joining or expect `Frame.InvalidPlan`.

`A` and `B` are the left and right rows. `K` is the tuple of shared names and `How` selects the output shape. If you extract the options, keep their literal types with `as const`. Otherwise TypeScript may widen `on` to `string[]` and forget that the list is nonempty.

`how: "inner"` emits each matching pair. `how: "left"` also keeps unmatched left rows. It widens each right-hand non-key field to include `null`. The left key appears once. In the example, `Frame.Row<typeof plan>` has `id: number` and `city: string | null`. Both inputs contribute source errors and requirements. No executor is needed to build the plan.

## What cardinality checks

Choose `"many-to-one"` for a lookup with unique right keys, `"one-to-many"` for unique left keys, `"one-to-one"` for both, or `"many-to-many"` to allow repeats on both sides. Two left rows matching three right rows produce six pairs. Input order is left first, then right for each match.

`Frame.check` validates the plan without reading keys. When the query runs, even an unmatched duplicate on a constrained side fails with `Frame.DataViolation` (rule `duplicate-join-key`). A subsequent `Frame.preview` or `Frame.limit(0)` does not bypass the check. Check whether the key needs a revision on both sides or select one revision first. Allowing duplicates can multiply rows.

## Missing keys and empty tables

If any key component is absent, `undefined` or `null`, the row can neither match nor violate uniqueness. After validation, an empty left side yields no rows. A left join against an empty lookup needs column names to fill unmatched rows. Use `Frame.fromRows([], { schema })` or a projection on the right. A type annotation alone can lead to `Frame.InvalidPlan` at execution.

## Execution cost

The local executor indexes the right input in memory. A uniqueness check on the left also buffers left matches before emitting rows. Polars accepts two compatible Parquet plans and rejects signed Int64 and nested columns even outside the key. Check the Polars guide before moving a local query.

## TypeScript

Overload 1

```ts
<B extends object, BE, BR, const K extends NonEmpty<Name<B>>, How extends JoinOptions["how"]>(right: Frame<B, BE, BR>, options: JoinOn<K, How>): <A extends object, E, R>(left: Frame<A, E, R> & HasKeys<A, K[number]>) => Frame<JoinResult<A, B, K[number], How>, E | BE, R | BR>
```

Overload 2

```ts
<A extends object, B extends object, E, R, BE, BR, const K extends NonEmpty<CommonName<A, B>>, How extends JoinOptions["how"]>(left: Frame<A, E, R>, right: Frame<B, BE, BR>, options: JoinOn<K, How>): Frame<JoinResult<A, B, K[number], How>, E | BE, R | BR>
```

### Supporting types

```ts
type NonEmpty<A> = readonly [
    A,
    ...ReadonlyArray<A>
];
```

```ts
type Name<A> = Extract<keyof A, string>;
```

```ts
interface JoinOptions {
    readonly on: ReadonlyArray<string>;
    readonly how: "left" | "inner";
    readonly cardinality: JoinCardinality;
}
```

```ts
type JoinOn<K, How> = {
    readonly on: K;
    readonly how: How;
    readonly cardinality: JoinOptions["cardinality"];
};
```

```ts
type HasKeys<A, K> = [
    K
] extends [
    keyof A
] ? unknown : never;
```

```ts
type JoinResult<A, B, K, How> = Merge<{
    [P in keyof B as Exclude<P, K | symbol>]: B[P] | (How extends "left" ? null : never);
}, A>;
```

```ts
type Merge<A, B> = Simplify<Omit<A, keyof B> & B>;
```

```ts
type Simplify<A> = {
    [K in keyof A]: A[K];
};
```

```ts
type CommonName<A, B> = Name<A> & keyof B;
```

### Other import paths

- `import type { join } from "@foldy/frame/adapter"` · `typeof join`

## Troubleshooting

- [`duplicate-join-key`](/foldy/docs/troubleshooting/#duplicate-join-key) — `Frame.join` found a repeated key on a constrained side. Check revisions and key granularity before changing cardinality.

## See also

- [Join two tables without multiplying rows](/foldy/docs/join-tables.md)

- [Catch a missing price](/foldy/docs/examples/frame/join.md)
- [How much will the order cost?](/foldy/docs/examples/frame/restock.md)

[`Frame.JoinCardinality`](/foldy/docs/reference/frame/Frame.JoinCardinality.md) · [`Frame.select`](/foldy/docs/reference/frame/Frame.select.md) · [`Frame.concat`](/foldy/docs/reference/frame/Frame.concat.md) · [`Frame.diff`](/foldy/docs/reference/frame/Frame.diff.md) · [`Frame.DataViolation`](/foldy/docs/reference/frame/Frame.DataViolation.md) · [`Frame`](/foldy/docs/reference/frame/Frame.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/combine.ts#L16)
