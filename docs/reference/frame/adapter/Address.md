# Address

`@foldy/frame/adapter` · type

One of three position or label requests. A `Slice` has an explicit possibly undefined end. A `Loc` uses tuples internally, including for a single key.

```ts
import type { Address } from "@foldy/frame/adapter"
```

## TypeScript

```ts
type Address = {
    readonly _tag: "Slice";
    readonly start: number;
    readonly end: number | undefined;
} | {
    readonly _tag: "TakeAt";
    readonly positions: ReadonlyArray<number>;
} | {
    readonly _tag: "Loc";
    readonly fields: ReadonlyArray<string>;
    readonly keys: ReadonlyArray<ReadonlyArray<IndexAtom>>;
};
```

- [`Address._tag`](/foldy/docs/reference/frame/adapter/Address/#member-_tag) — `Slice` selects a range, `TakeAt` selects positions and `Loc` selects index keys. Narrow before reading the matching payload.

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { validateAddress, type Address } from "@foldy/frame/adapter"

const address: Address = { _tag: "TakeAt", positions: [-1, 0] }
validateAddress(address, undefined)
console.log(JSON.stringify(address.positions))
```

Expected output

```json
[-1,0]
```

## See also

- [Writing an adapter](/foldy/docs/adapters.md)

[`validateAddress`](/foldy/docs/reference/frame/adapter/validateAddress.md) · [`Frame.slice`](/foldy/docs/reference/frame/Frame.slice.md) · [`Frame.takeAt`](/foldy/docs/reference/frame/Frame.takeAt.md) · [`Frame.indexBy`](/foldy/docs/reference/frame/Frame.indexBy.md) · [`IndexAtom`](/foldy/docs/reference/frame/adapter/IndexAtom.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/internal/plan.ts#L87)
