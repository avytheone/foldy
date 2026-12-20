# codec

`@foldy/stats/adapter` · function

Connect an owned fitted value to a wire schema. The encoder extracts portable parameters. The decoder reconstructs local methods and attaches the original identity under `owner`.

```ts
import { codec } from "@foldy/stats/adapter"
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect, Schema } from "effect"
import { codec, owner, type Identity } from "@foldy/stats/adapter"

const identity: Identity<"lab/Count", 1> = ["lab/Count", 1]
type Model = { [owner]: typeof identity, n: number }
const Count = codec(identity, Schema.Number,
  (value: Model) => value.n,
  n => ({ [owner]: identity, n }),
)
const value = await Effect.runPromise(Schema.decodeUnknownEffect(Count)(4))
console.log(JSON.stringify([value[owner], value.n]))
```

Expected output

```json
[["lab/Count",1],4]
```

## Behavior

Include identity, binding checks and parameter constraints in the wire schema for persistent models. A decoder’s `StatsError` becomes a schema issue. Other thrown errors remain defects.

## TypeScript

```ts
<I extends string, V extends number, M, W>(identity: Identity<I, V>, wire: Schema.Codec<W>, encode: (fit: M) => W, decode: (snapshot: W) => M): Schema.Codec<M, W>
```

## See also

- [Statistical models](/foldy/docs/statistical-models.md)

[`owner`](/foldy/docs/reference/stats/adapter/owner.md) · [`Identity`](/foldy/docs/reference/stats/adapter/Identity.md) · [`fingerprint`](/foldy/docs/reference/stats/adapter/fingerprint.md) · [`ModelDefinition`](/foldy/docs/reference/stats/ModelDefinition.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/internal/declaration.ts#L52)
