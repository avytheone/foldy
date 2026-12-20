# declaration

`@foldy/stats/adapter` · function

Build a versioned class with static `fit`, `Fitted` and `Current`. Choose a distinct kind and identity. The service key includes the kind, identifier and version.

```ts
import { declaration } from "@foldy/stats/adapter"
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { declaration } from "@foldy/stats/adapter"

type Row = { x: number }
const Count = declaration<"lab/Count", 1, Row, number, number>(
  ["lab/Count", 1], "count", () => ({
    Fitted: Schema.Number,
    fit: data => Frame.collect(data).pipe(Effect.map(rows => rows.length)),
  }),
)
const data = Frame.fromRows([{ x: 2 }, { x: 4 }])
const read = Count.fit(data).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Expected output

```json
2
```

## Behavior

Invalid identity throws synchronously. The adapter caches a successfully prepared formula and codec. Each fit still reads its own frame. Preparation can throw through the `Fitted` getter. During fit a thrown `StatsError` becomes a typed failure.

## TypeScript

```ts
<I extends string, V extends number, A extends object, M, S>(identity: Identity<I, V>, kind: string, prepare: () => Prepared<A, M, S>): ModelDefinition<I, V, A, M, S>
```

### Supporting types

```ts
interface Prepared<A extends object, M, S> extends Definition<A, M> {
    readonly Fitted: Schema.Codec<M, S>;
}
```

## See also

- [Statistical models](/foldy/docs/statistical-models.md)

[`ModelDefinition`](/foldy/docs/reference/stats/ModelDefinition.md) · [`Definition`](/foldy/docs/reference/stats/adapter/Definition.md) · [`Identity`](/foldy/docs/reference/stats/adapter/Identity.md) · [`codec`](/foldy/docs/reference/stats/adapter/codec.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/internal/declaration.ts#L31)
