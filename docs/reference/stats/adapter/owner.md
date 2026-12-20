# owner

`@foldy/stats/adapter` · value

Symbol for the identity of a live model value. `codec` tests the tuple by reference. Recreate this property on decode. JSON serialization alone cannot preserve symbol keys.

```ts
import { owner } from "@foldy/stats/adapter"
```

## TypeScript

```ts
typeof owner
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

## See also

- [Statistical models](/foldy/docs/statistical-models.md)

[`Identity`](/foldy/docs/reference/stats/adapter/Identity.md) · [`codec`](/foldy/docs/reference/stats/adapter/codec.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/internal/declaration.ts#L8)
