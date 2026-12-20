# Frame.diff

`@foldy/frame` · function

Compare two versions using a stable key. Emit additions, removals and changes to the chosen fields. Omit unchanged records.

```ts
import { Frame } from "@foldy/frame"
```

```text
Frame.diff(before, after, options)
before.pipe(Frame.diff(after, options))
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

### Direct call

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const before = Frame.fromRows([{ id: 1, n: 5 }])
const after = Frame.fromRows([{ id: 1, n: 8 }, { id: 2, n: 4 }])
const plan = Frame.diff(before, after, {
  key: ["id"], compare: ["n"],
})

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

### In a pipe

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const before = Frame.fromRows([{ id: 1, n: 5 }])
const after = Frame.fromRows([{ id: 1, n: 8 }, { id: 2, n: 4 }])
const plan = before.pipe(Frame.diff(after, {
  key: ["id"], compare: ["n"],
}))

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

### Expected output of either program

```json
[{"kind":"changed","key":{"id":1},"before":{"n":5},"after":{"n":8}},{"kind":"added","key":{"id":2},"before":null,"after":{"n":4}}]
```

## Behavior

Use a nonempty `key` and a `compare` list of shared field names. An empty comparison list detects only additions and removals. Compared values use Effect equality. For an optional field, absence differs from explicit undefined or null. JSON serialization can hide that distinction.

The local executor reads both sides and requires unique, present keys before yielding a difference. Missing key values give `missing-diff-key`. Repeats give `duplicate-diff-key`. Comparing with an empty version yields only additions or removals. Both errors and services are combined. Polars has no diff operation.

## TypeScript

Overload 1

```ts
<B extends object, BE, BR, const K extends NonEmpty<Name<B>>, const C extends ReadonlyArray<Name<B>>>(after: Frame<B, BE, BR>, options: Compare<K, C>): <A extends object, E, R>(before: Frame<A, E, R> & HasKeys<A, K[number] | C[number]>) => Frame<Difference<A, B, K[number], C[number]>, E | BE, R | BR>
```

Overload 2

```ts
<A extends object, B extends object, AE, AR, BE, BR, const K extends NonEmpty<CommonName<A, B>>, const C extends ReadonlyArray<CommonName<A, B>>>(before: Frame<A, AE, AR>, after: Frame<B, BE, BR>, options: Compare<K, C>): Frame<Difference<A, B, K[number], C[number]>, AE | BE, AR | BR>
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
type Compare<K, C> = {
    readonly key: K;
    readonly compare: C;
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
type Difference<A, B, K, C> = DiffRow<DiffKey<A, K> | DiffKey<B, K>, Pick<A, Extract<C, keyof A>>, Pick<B, Extract<C, keyof B>>>;
```

```ts
type DiffKey<A, K> = {
    [P in Extract<K, keyof A>]-?: NonNullable<A[P]>;
};
```

```ts
type CommonName<A, B> = Name<A> & keyof B;
```

### Other import paths

- `import type { diff } from "@foldy/frame/adapter"` · `typeof diff`

## Troubleshooting

- [`duplicate-diff-key`](/foldy/docs/troubleshooting/#duplicate-diff-key) — `Frame.diff` needs one row per key in each snapshot. Compare at the right level or aggregate first.
- [`missing-diff-key`](/foldy/docs/troubleshooting/#missing-diff-key) — A comparison key is absent or missing. Reject or repair incomplete identities before `Frame.diff`.

## See also

- [Compare two snapshots](/foldy/docs/compare-snapshots.md)

- [Check the delivery](/foldy/docs/examples/frame/delivery.md)

[`Frame.DiffRow`](/foldy/docs/reference/frame/Frame.DiffRow.md) · [`Frame.join`](/foldy/docs/reference/frame/Frame.join.md) · [`Frame.withMaterialized`](/foldy/docs/reference/frame/Frame.withMaterialized.md) · [`Frame.DataViolation`](/foldy/docs/reference/frame/Frame.DataViolation.md) · [`Frame`](/foldy/docs/reference/frame/Frame.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/combine.ts#L55)
