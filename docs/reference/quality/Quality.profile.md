# Quality.profile

`@foldy/quality` · function

Run one global summary over explicitly named scalar columns. Collect just the summary row.

```ts
import { Quality } from "@foldy/quality"
```

```text
Quality.profile(plan, "sku", "fee")
plan.pipe(Quality.profile("sku", "fee"))
```

Result `Quality.Profile`

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

### In a pipe

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Quality } from "@foldy/quality"

const input = Frame.fromRows([{ sku: "A", fee: 0 }, { sku: "A", fee: null }])
const measured = input.pipe(Quality.profile("sku", "fee"))
const profile: Quality.Profile<"sku" | "fee"> = await Effect.runPromise(measured.pipe(Effect.provide(Frame.local)))
const sku: Quality.ColumnProfile = profile.columns.sku
console.log(JSON.stringify({ sku, missingFees: profile.columns.fee.missing }))
```

### Direct call

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Quality } from "@foldy/quality"

const input = Frame.fromRows([{ sku: "A", fee: 0 }, { sku: "A", fee: null }])
const measured = Quality.profile(input, "sku", "fee")
const profile: Quality.Profile<"sku" | "fee"> = await Effect.runPromise(measured.pipe(Effect.provide(Frame.local)))
const sku: Quality.ColumnProfile = profile.columns.sku
console.log(JSON.stringify({ sku, missingFees: profile.columns.fee.missing }))
```

### Expected output of either program

```json
{"sku":{"known":2,"missing":0,"missingRate":0,"distinctKnown":1,"duplicates":1},"missingFees":1}
```

## Behavior

Use distinct nonempty names as literals or a fixed tuple. At least one is required. Select nested values into scalar columns first. Each run covers the entire supplied query, with no sampling.

The Effect keeps the source errors and services and adds `Frame.Failure` and `Frame.Executor`. A simple local stream opens once. Exact distinct counting holds a set per column. Polars runs supported summaries natively.

## TypeScript

Overload 1

```ts
<const F extends Names>(...fields: F & Fixed<F>): <A extends object, E, R>(input: Frame<A, E, R> & ([F[number]] extends [ScalarKey<NoInfer<A>>] ? unknown : never)) => Measured<F, E, R>
```

Overload 2

```ts
<A extends object, E, R, const F extends Names<ScalarKey<NoInfer<A>>>>(input: Frame<A, E, R>, ...fields: F & Fixed<F>): Measured<F, E, R>
```

### Supporting types

```ts
type Names<K extends string = string> = readonly [
    K,
    ...K[]
];
```

```ts
type Fixed<F extends Names> = number extends F["length"] ? never : true extends Types.IsUnion<F> ? never : {
    [I in keyof F]: string extends F[I] ? never : true extends Types.IsUnion<F[I]> ? never : F[I];
};
```

```ts
type ScalarKey<A> = {
    [K in Field<A>]-?: unknown extends A[K] ? never : [
        A[K]
    ] extends [
        Cell
    ] ? K : never;
}[Field<A>];
```

```ts
type Field<A> = Extract<keyof A, string>;
```

```ts
type Cell = string | number | boolean | bigint | null | undefined;
```

```ts
type Measured<F extends Names, E, R> = Effect.Effect<Profile<F[number]>, E | Frame.Failure, R | Frame.Executor>;
```

## See also

- [Data quality before loading a batch](/foldy/docs/quality.md)

- [Can every SKU identify a row?](/foldy/docs/examples/quality/profile.md)
- [Should the catalog be loaded?](/foldy/docs/examples/quality/catalog.md)
- [What was the price at the till?](/foldy/docs/examples/quality/prices-at-sale.md)

[`Quality.Profile`](/foldy/docs/reference/quality/Quality.Profile-type.md) · [`Quality.assess`](/foldy/docs/reference/quality/Quality.assess.md) · [`Quality.diff`](/foldy/docs/reference/quality/Quality.diff.md) · [`Frame.summarize`](/foldy/docs/reference/frame/Frame.summarize.md) · [`Frame.nUnique`](/foldy/docs/reference/frame/Frame.nUnique.md) · [`Stats.describe`](/foldy/docs/reference/stats/Stats.describe.md) · [`Frame`](/foldy/docs/reference/frame/Frame.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/quality/src/profile.ts#L38)
