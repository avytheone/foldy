# WithFields

`@foldy/stats` · type

Adapt supported option roles to accept field optics alongside selector functions. Useful for annotating a reusable model or matrix configuration.

```ts
import type { WithFields } from "@foldy/stats"
```

## TypeScript

```ts
type WithFields<O> = {
    [K in keyof O]: K extends "columns" | "predictors" ? O[K] | Named<O[K]> : K extends "rowOrder" ? Order<O[K], O> : K extends "time" | "value" | "clusterBy" | "response" | "exposure" | "key" ? Input<O[K]> : O[K];
};
```

### Supporting types

```ts
type Named<F> = F extends (fields: infer A) => infer R ? {
    readonly [K in keyof R]: Reader<(fields: A) => R[K]>;
} : never;
```

```ts
type Reader<F> = F | FieldReader<F>;
```

```ts
type Order<Keys, O> = O extends {
    readonly columns: (fields: infer A) => unknown;
} ? {
    [K in keyof Keys]: Keys[K] | (FieldReader<(fields: A) => Frame.Expr<unknown>> & {
        readonly name: Keys[K];
    });
} : Keys;
```

```ts
type Input<F> = F | (F extends (source: never) => unknown ? FieldReader<F> : never);
```

### Other import paths

- `import type { WithFields } from "@foldy/stats/adapter"` · `WithFields`

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type WithFields, type MatrixOptions, type Columns } from "@foldy/stats"

const Row = Schema.Struct({ width: Schema.Number, height: Schema.Number })
type Row = typeof Row.Type
const columns: Columns<Row, "x" | "y"> = {
  x: Frame.field(Row, "width"), y: Frame.field(Row, "height"),
}
const options: WithFields<MatrixOptions<Row, "x" | "y">> = { columns }
const input = Frame.fromRows([{ width: 2, height: 3 }, { width: 4, height: 9 }])
const read = Stats.covarianceMatrix(input, options).pipe(Effect.provide(Frame.local))
const result = await Effect.runPromise(read)
console.log(JSON.stringify(result.values.x.y))
```

Expected output

```json
6
```

## See also

- [Field optics and selections](/foldy/docs/optics.md)

[`Column`](/foldy/docs/reference/stats/Column.md) · [`Columns`](/foldy/docs/reference/stats/Columns.md) · [`Stats.ols`](/foldy/docs/reference/stats/Stats.ols.md) · [`Stats.pca`](/foldy/docs/reference/stats/Stats.pca.md) · [`FieldReader`](/foldy/docs/reference/stats/adapter/FieldReader.md) · [`Frame`](/foldy/docs/reference/frame/Frame.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/internal/columns.ts#L28)
