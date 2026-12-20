# validateJoin

`@foldy/frame/adapter` · function

Validate the join mode, cardinality and shared keys. Semi and anti return the left column set even when right payload names overlap. Inner and left reject known collisions and return the union, or `undefined` for an unknown side.

```ts
import { validateJoin } from "@foldy/frame/adapter"
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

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
    readonly how: "left" | "inner" | "semi" | "anti";
    readonly cardinality: JoinCardinality;
}
```

```ts
type ColumnNames = ReadonlySet<string> | undefined;
```

## See also

- [Writing an adapter](/foldy/docs/adapters.md)

[`Frame.join`](/foldy/docs/reference/frame/Frame.join.md) · [`Frame.JoinCardinality`](/foldy/docs/reference/frame/Frame.JoinCardinality.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/internal/join.ts#L30)
