# Identity

`@foldy/stats/adapter` · type

A readonly tuple containing a nonblank id and a positive safe integer version. Reuse the same tuple object when binding a codec to live values.

```ts
import type { Identity } from "@foldy/stats/adapter"
```

## TypeScript

```ts
type Identity<I extends string, V extends number> = readonly [
    id: I,
    version: V
];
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

[`declaration`](/foldy/docs/reference/stats/adapter/declaration.md) · [`codec`](/foldy/docs/reference/stats/adapter/codec.md) · [`owner`](/foldy/docs/reference/stats/adapter/owner.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/internal/declaration.ts#L7)
