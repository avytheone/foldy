# IndexAtom

`@foldy/frame/adapter` · type

A scalar component of a lookup label. The executor also requires numbers to be finite. Null and undefined are invalid labels.

```ts
import type { IndexAtom } from "@foldy/frame/adapter"
```

## TypeScript

```ts
type IndexAtom = string | number | boolean | bigint;
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import type { IndexAtom } from "@foldy/frame/adapter"

const keys = [2, 1, 2] satisfies readonly IndexAtom[]
const read = Frame.fromRows([{ id: 1 }, { id: 2 }]).pipe(
  Frame.indexBy("id").loc(keys), Frame.collect, Effect.provide(Frame.local),
)
const rows = await Effect.runPromise(read)
console.log(JSON.stringify(rows.map(r => r.id)))
```

Expected output

```json
[2,1,2]
```

## See also

- [Writing an adapter](/foldy/docs/adapters.md)

[`Frame.indexBy`](/foldy/docs/reference/frame/Frame.indexBy.md) · [`validateAddress`](/foldy/docs/reference/frame/adapter/validateAddress.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/internal/plan.ts#L86)
