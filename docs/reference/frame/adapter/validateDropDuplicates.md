# validateDropDuplicates

`@foldy/frame/adapter` · function

Check distinct, nonempty key names and a normalized `keep` policy. Pass `"first"` explicitly when adapting the default.

```ts
import { validateDropDuplicates } from "@foldy/frame/adapter"
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { validateDropDuplicates } from "@foldy/frame/adapter"

const options = { by: ["id"], keep: "first" } as const
validateDropDuplicates(options, new Set(["id"]))
console.log(JSON.stringify(options.keep))
```

Expected output

```json
"first"
```

## Behavior

Synchronous validation. Invalid options throw `Frame.InvalidPlan` even without rows. An executor must translate this exception into its Effect error channel. The check cannot examine the data.

A set of names means the columns are known. Pass `undefined` for an unknown schema. An empty set and an unknown schema have different meanings.

## TypeScript

```ts
(options: DropDuplicatesOptions, declared: ColumnNames): void
```

### Supporting types

```ts
interface DropDuplicatesOptions {
    readonly by: ReadonlyArray<string>;
    readonly keep: "first" | "last" | "none";
}
```

```ts
type ColumnNames = ReadonlySet<string> | undefined;
```

## See also

- [Writing an adapter](/foldy/docs/adapters.md)

[`Frame.dropDuplicates`](/foldy/docs/reference/frame/Frame.dropDuplicates.md) · [`validateAddress`](/foldy/docs/reference/frame/adapter/validateAddress.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/internal/distinct.ts#L53)
