# validateJoin

`@foldy/frame/adapter` · function

Validate join mode, cardinality, shared keys and known name collisions. Return the union of declared columns or undefined if one side is unknown.

```ts
import { validateJoin } from "@foldy/frame/adapter"
```

## Runnable example

[Set up the workspace](/foldy/docs/start.md). Save as `main.ts` at the root and run `bun main.ts`.

```ts
import { validateJoin } from "@foldy/frame/adapter"

const columns = validateJoin(
  { on: ["id"], how: "left", cardinality: "many-to-one" },
  new Set(["id", "n"]), new Set(["id", "city"]),
)
console.log(JSON.stringify(Array.from(columns ?? [])))
```

Expected output

```json
["id","n","city"]
```

## Behavior

Synchronous validation. Invalid options throw `Frame.InvalidPlan` even without rows. An executor must translate this exception into its Effect error channel. The check cannot examine the data.

A set of names means the columns are known. Pass `undefined` for an unknown schema. An empty set and an unknown schema have different meanings.

## TypeScript

```ts
(options: JoinOptions, left: ColumnNames, right: ColumnNames): ColumnNames
```

### Supporting types

```ts
interface JoinOptions {
    readonly on: ReadonlyArray<string>;
    readonly how: "left" | "inner";
    readonly cardinality: JoinCardinality;
}
```

```ts
type ColumnNames = ReadonlySet<string> | undefined;
```

## See also

- [Writing an adapter](/foldy/docs/adapters.md)

[`Frame.join`](/foldy/docs/reference/frame/Frame.join.md) · [`Frame.JoinCardinality`](/foldy/docs/reference/frame/Frame.JoinCardinality.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/internal/join.ts#L28)
