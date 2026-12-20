# Frame.distinct

`@foldy/frame` · function

Return one copy of each unique row or project unique combinations of the specified fields.

```ts
import { Frame } from "@foldy/frame"
```

```text
Frame.distinct(plan)
Frame.distinct(plan, "site")
plan.pipe(Frame.distinct("site"))
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

### In a pipe

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const data = Frame.fromRows([{ id: 1, site: "A" }, { id: 2, site: "A" }])
const plan = data.pipe(Frame.distinct("site"))

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

### Direct call

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const data = Frame.fromRows([{ id: 1, site: "A" }, { id: 2, site: "A" }])
const plan = Frame.distinct(data, "site")

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

### Expected output of either program

```json
[{"site":"A"}]
```

## Behavior

With names, only those columns survive. Locally the first occurrence wins, the set of observed keys grows in memory and an absent own property differs from one explicitly set to undefined or null. Empty input remains empty. Polars supports distinct rows on compatible scans.

## TypeScript

Overload 1

```ts
<const K extends readonly [] | NonEmpty<string>>(...fields: K): <A extends object, E, R>(self: WithFields<A, E, R, K[number]>) => Frame<DistinctRow<A, K>, E, R>
```

Overload 2

```ts
<A extends object, E, R, const K extends readonly [] | NonEmpty<Extract<keyof A, string>>>(self: Frame<A, E, R>, ...fields: K): Frame<DistinctRow<A, K>, E, R>
```

### Supporting types

```ts
type NonEmpty<A> = readonly [
    A,
    ...ReadonlyArray<A>
];
```

```ts
type WithFields<A extends object, E, R, K> = Frame<A, E, R> & ([
    K
] extends [
    keyof A
] ? unknown : never);
```

```ts
type DistinctRow<A, K extends ReadonlyArray<string>> = K extends readonly [
] ? A : Pick<A, Extract<K[number], keyof A>>;
```

### Other import paths

- `import type { distinct } from "@foldy/frame/adapter"` · `typeof distinct`

## See also

- [Rows and expressions](/foldy/docs/queries.md)

- [Clean up the catalog](/foldy/docs/examples/frame/catalog.md)

[`Frame.dropDuplicates`](/foldy/docs/reference/frame/Frame.dropDuplicates.md) · [`Frame.nUnique`](/foldy/docs/reference/frame/Frame.nUnique.md) · [`Frame.select`](/foldy/docs/reference/frame/Frame.select.md) · [`Frame`](/foldy/docs/reference/frame/Frame.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/frame.ts#L357)
