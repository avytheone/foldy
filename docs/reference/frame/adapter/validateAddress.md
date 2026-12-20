# validateAddress

`@foldy/frame/adapter` · function

Check safe integer bounds or positions and validate label arity and scalar types. Missing positions or keys are detected later by the reader.

```ts
import { validateAddress } from "@foldy/frame/adapter"
```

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

## Behavior

Synchronous validation. Invalid options throw `Frame.InvalidPlan` even without rows. An executor must translate this exception into its Effect error channel. The check cannot examine the data.

A set of names means the columns are known. Pass `undefined` for an unknown schema. An empty set and an unknown schema have different meanings.

## TypeScript

```ts
(address: Address, declared: ColumnNames): void
```

### Supporting types

```ts
type ColumnNames = ReadonlySet<string> | undefined;
```

## See also

- [Writing an adapter](/foldy/docs/adapters.md)

[`Address`](/foldy/docs/reference/frame/adapter/Address.md) · [`Frame.takeAt`](/foldy/docs/reference/frame/Frame.takeAt.md) · [`Frame.indexBy`](/foldy/docs/reference/frame/Frame.indexBy.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/internal/address.ts#L6)
