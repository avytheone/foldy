# Frame.indexBy

`@foldy/frame` · function

Build a label lookup. Pass `.loc(labels)` to the pipeline to retain every match in label order.

```ts
import { Frame } from "@foldy/frame"
```

```text
plan.pipe(Frame.indexBy("id").loc([3, 1]))
plan.pipe(Frame.indexBy("x", "y").loc([[3, 1]]))
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const data = Frame.fromRows([{ id: 1 }, { id: 3 }, { id: 3 }])
const plan = data.pipe(Frame.indexBy("id").loc([3, 1]))

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Expected output

```json
[{"id":3},{"id":3},{"id":1}]
```

## Behavior

Use a scalar for a single column and a tuple per label for a composite key. Supported labels are strings, finite numbers, booleans and bigints. Repeated labels repeat matches. Null keys cannot match. A label with no match gives `missing-index-key` even on empty input.

The helper describes a plan step for local or Polars execution. It does not maintain a persistent index. For a forgiving membership filter in input order use `expr.isIn` instead.

## TypeScript

```ts
<const K extends NonEmpty<string>>(...fields: K): { readonly loc: <const L extends ReadonlyArray<IndexLabel<Record<string, IndexAtom>, K>>>(labels: L) => <A extends object, E, R>(input: Frame<A, E, R> & IndexConstraint<NoInfer<A>, K, L[number]>) => Frame<A, E, R>; }
```

### Supporting types

```ts
type NonEmpty<A> = readonly [
    A,
    ...ReadonlyArray<A>
];
```

```ts
type IndexLabel<A, K extends NonEmpty<string>> = K extends readonly [
    string
] ? NonNullable<A[Extract<K[0], keyof A>]> : {
    readonly [I in keyof K]: NonNullable<A[Extract<K[I], keyof A>]>;
};
```

```ts
type IndexConstraint<A, K extends NonEmpty<string>, L> = [
    Unindexable<A, K[number]>
] extends [
    never
] ? [
    L
] extends [
    IndexLabel<A, K>
] ? unknown : never : never;
```

```ts
type Unindexable<A, K extends string> = K extends keyof A ? unknown extends A[K] ? K : [
    NonNullable<A[K]>
] extends [
    never
] ? K : [
    NonNullable<A[K]>
] extends [
    IndexAtom
] ? never : K : K;
```

### Other import paths

- `import type { indexBy } from "@foldy/frame/adapter"` · `typeof indexBy`

## Troubleshooting

- [`missing-index-key`](/foldy/docs/troubleshooting/#missing-index-key) — `Frame.indexBy` could not locate a requested key. Check spelling, value types and the missing-key policy.

## See also

- [Compare two snapshots](/foldy/docs/compare-snapshots.md)

- [Find a requested title](/foldy/docs/examples/frame/indexing.md)

[`Frame.takeAt`](/foldy/docs/reference/frame/Frame.takeAt.md) · [`Frame.where`](/foldy/docs/reference/frame/Frame.where.md) · [`Frame.join`](/foldy/docs/reference/frame/Frame.join.md) · [`IndexAtom`](/foldy/docs/reference/frame/adapter/IndexAtom.md) · [`Frame`](/foldy/docs/reference/frame/Frame.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/frame.ts#L114)
