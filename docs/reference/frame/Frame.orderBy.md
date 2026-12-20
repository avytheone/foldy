# Frame.orderBy

`@foldy/frame` · function

Sort rows by one or more expressions in priority order. Add a unique final key before positional access.

```ts
import { Frame } from "@foldy/frame"
```

```text
Frame.orderBy(plan, $ => [$.score.desc(), $.id.asc()])
plan.pipe(Frame.orderBy($ => [$.score.desc(), $.id.asc()]))
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

### In a pipe

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

type Row = { id: number, score?: number }
const data = Frame.fromRows<Row>([
  { id: 2, score: 8 }, { id: 3 }, { id: 1, score: 8 },
])
const order = ($: Frame.Fields<Row>) => [
  $.score.fillNull(null).desc(), $.id.asc(),
] satisfies [Frame.SortKey, ...Frame.SortKey[]]
const plan = data.pipe(Frame.orderBy(order))

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

### Direct call

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

type Row = { id: number, score?: number }
const data = Frame.fromRows<Row>([
  { id: 2, score: 8 }, { id: 3 }, { id: 1, score: 8 },
])
const order = ($: Frame.Fields<Row>) => [
  $.score.fillNull(null).desc(), $.id.asc(),
] satisfies [Frame.SortKey, ...Frame.SortKey[]]
const plan = Frame.orderBy(data, order)

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

### Expected output of either program

```json
[{"id":1,"score":8},{"id":2,"score":8},{"id":3}]
```

## Behavior

The builder returns a nonempty tuple of sort keys. The local executor buffers the rows and preserves input order on ties. Missing values sort last locally in either direction. For `score?: number` use `$.score.fillNull(null).desc()`. The key type permits `null` and excludes `undefined`. A NaN key gives `unordered-sort-key`. An empty list of keys gives `Frame.InvalidPlan`.

The row type, errors and services do not change. An empty input yields no rows. For supported scalar keys both executors preserve ties, place missing values last and order strings by UTF-16 code units. A later limit bounds output. Sorting can still require the whole input.

## TypeScript

Overload 1

```ts
<A extends object>(build: Build<A, NonEmpty<SortKey>>): Transform<A>
```

Overload 2

```ts
<A extends object, E, R>(self: Frame<A, E, R>, build: Build<A, NonEmpty<SortKey>>): Frame<A, E, R>
```

### Supporting types

```ts
type Build<A extends object, P> = (fields: Fields<A>) => P;
```

```ts
type NonEmpty<A> = readonly [
    A,
    ...ReadonlyArray<A>
];
```

### Other import paths

- `import type { orderBy } from "@foldy/frame/adapter"` · `typeof orderBy`

## Troubleshooting

- [`unordered-sort-key`](/foldy/docs/troubleshooting/#unordered-sort-key) — A sort key evaluated to NaN. Validate or repair the expression before `Frame.orderBy`.

## See also

- [Rows and expressions](/foldy/docs/queries.md)

- [Which records are running low?](/foldy/docs/examples/frame/shelf.md)
- [Should the catalog be loaded?](/foldy/docs/examples/quality/catalog.md)
- [Clean up the catalog](/foldy/docs/examples/frame/catalog.md)

[`expr.asc`](/foldy/docs/reference/frame/expr.asc.md) · [`expr.desc`](/foldy/docs/reference/frame/expr.desc.md) · [`Frame.SortKey`](/foldy/docs/reference/frame/Frame.SortKey.md) · [`Frame.window`](/foldy/docs/reference/frame/Frame.window.md) · [`Frame.takeAt`](/foldy/docs/reference/frame/Frame.takeAt.md) · [`Frame.Fields`](/foldy/docs/reference/frame/Frame.Fields.md) · [`Frame.Transform`](/foldy/docs/reference/frame/Frame.Transform.md) · [`Frame`](/foldy/docs/reference/frame/Frame.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/frame.ts#L280)
