# Frame.dropDuplicates

`@foldy/frame` · function

Keep entire rows by a nonempty key list `by`. The default keeps the first row for each key in the current order.

```ts
import { Frame } from "@foldy/frame"
```

```text
Frame.dropDuplicates(plan, { by: ["id"], keep: "last" })
plan.pipe(Frame.dropDuplicates({ by: ["id"], keep: "last" }))
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

### In a pipe

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const revisions = Frame.fromRows([{ id: 1, v: 1 }, { id: 1, v: 2 }])
const ordered = revisions.pipe(Frame.orderBy($ => [$.v.asc()]))
const plan = ordered.pipe(Frame.dropDuplicates({ by: ["id"], keep: "last" }))

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

### Direct call

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const revisions = Frame.fromRows([{ id: 1, v: 1 }, { id: 1, v: 2 }])
const ordered = revisions.pipe(Frame.orderBy($ => [$.v.asc()]))
const plan = Frame.dropDuplicates(ordered, { by: ["id"], keep: "last" })

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

### Expected output of either program

```json
[{"id":1,"v":2}]
```

## Behavior

Sort by revision first if you need the most recent row. `keep: "last"` keeps the final occurrence. `"none"` removes every row of repeated keys. Both require seeing the end of the input. An invalid policy gives `Frame.InvalidPlan`.

Locally, null, undefined and absent key cells fall into the same bucket. Unlike `Frame.distinct`, non-key fields survive. The step also works with Polars. No rows are introduced on empty input.

## TypeScript

Overload 1

```ts
<const K extends NonEmpty<string>>(options: DropBy<K>): <A extends object, E, R>(self: WithFields<A, E, R, K[number]>) => Frame<A, E, R>
```

Overload 2

```ts
<A extends object, E, R>(self: Frame<A, E, R>, options: DropBy<NonEmpty<Extract<keyof A, string>>>): Frame<A, E, R>
```

### Supporting types

```ts
type NonEmpty<A> = readonly [
    A,
    ...ReadonlyArray<A>
];
```

```ts
type DropBy<K> = {
    readonly by: K;
    readonly keep?: DropDuplicatesOptions["keep"];
};
```

```ts
interface DropDuplicatesOptions {
    readonly by: ReadonlyArray<string>;
    readonly keep: "first" | "last" | "none";
}
```

```ts
type WithFields<A extends object, E, R, K> = Frame<A, E, R> & ([
    K
] extends [
    keyof A
] ? unknown : never);
```

### Other import paths

- `import type { dropDuplicates } from "@foldy/frame/adapter"` · `typeof dropDuplicates`

## See also

- [Rows and expressions](/foldy/docs/queries.md)

- [Reconcile a late upload](/foldy/docs/examples/frame/concat.md)

[`Frame.distinct`](/foldy/docs/reference/frame/Frame.distinct.md) · [`Frame.orderBy`](/foldy/docs/reference/frame/Frame.orderBy.md) · [`Frame.join`](/foldy/docs/reference/frame/Frame.join.md) · [`Frame`](/foldy/docs/reference/frame/Frame.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/frame.ts#L369)
