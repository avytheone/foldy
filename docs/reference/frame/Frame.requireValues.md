# Frame.requireValues

`@foldy/frame` · function

Keep rows with a known value in every listed field. The selected fields become required and non-nullable.

```ts
import { Frame } from "@foldy/frame"
```

```text
Frame.requireValues(plan, "name", "age")
plan.pipe(Frame.requireValues("name", "age"))
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

### In a pipe

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const data: { x?: number | null }[] = [{}, { x: null }, { x: 0 }]
const plan = Frame.fromRows(data).pipe(Frame.requireValues("x"))
type Row = Frame.Row<typeof plan> // x: number

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

### Direct call

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const data: { x?: number | null }[] = [{}, { x: null }, { x: 0 }]
const plan = Frame.requireValues(Frame.fromRows(data), "x")
type Row = Frame.Row<typeof plan> // x: number

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

### Expected output of either program

```json
[{"x":0}]
```

## Behavior

Supply at least one field name. Absent properties, null and undefined all remove a row. Zero, false and empty strings survive. An empty input stays empty. Both local and Polars execution support this filter and preserve source errors and services.

## TypeScript

Overload 1

```ts
<const K extends NonEmpty<string>>(...fields: K): <A extends object, E, R>(self: WithFields<A, E, R, K[number]>) => Frame<Present<A, Extract<K[number], keyof A>>, E, R>
```

Overload 2

```ts
<A extends object, E, R, const K extends NonEmpty<Extract<keyof A, string>>>(self: Frame<A, E, R>, ...fields: K): Frame<Present<A, K[number]>, E, R>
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
type Present<A, K extends keyof A> = Omit<A, K> & {
    [P in K]-?: NonNullable<A[P]>;
};
```

### Other import paths

- `import type { requireValues } from "@foldy/frame/adapter"` · `typeof requireValues`

## See also

- [Handle missing values](/foldy/docs/missing-values.md)

- [Should the catalog be loaded?](/foldy/docs/examples/quality/catalog.md)
- [What was the price at the till?](/foldy/docs/examples/quality/prices-at-sale.md)
- [Did stock fall overnight?](/foldy/docs/examples/frame/window.md)

[`Frame.where`](/foldy/docs/reference/frame/Frame.where.md) · [`expr.fillNull`](/foldy/docs/reference/frame/expr.fillNull.md) · [`expr.isNotNull`](/foldy/docs/reference/frame/expr.isNotNull.md) · [`Frame`](/foldy/docs/reference/frame/Frame.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/frame.ts#L167)
