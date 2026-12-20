# NamedFilter

`@foldy/frame/adapter` · type

A class-like contract carrying a display name and predicate for decoded rows. Obtain it from `Frame.Filter` and pass the class to `Frame.where`.

```ts
import type { NamedFilter } from "@foldy/frame/adapter"
```

## TypeScript

```ts
interface NamedFilter<A extends object> {
    new (): object;
    readonly [filterKey]: {
        readonly name: string;
        readonly predicate: Predicate<A>;
    };
}
```

### Supporting types

```ts
type Predicate<A extends object> = (fields: Fields<A>) => Expr<boolean | null>;
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import type { NamedFilter } from "@foldy/frame/adapter"

class Open extends Frame.Filter("lab/Open", {
  requires: { balance: Schema.Number },
  where: $ => $.balance.gt(0),
}) {}
const read = (filter: NamedFilter<{ balance: number }>) =>
  Frame.fromRows([{ balance: 0 }, { balance: 5 }]).pipe(
    Frame.where(filter), Frame.collect, Effect.provide(Frame.local),
  )
console.log(JSON.stringify(await Effect.runPromise(read(Open))))
```

Expected output

```json
[{"balance":5}]
```

## See also

- [Writing an adapter](/foldy/docs/adapters.md)

[`Frame.Filter`](/foldy/docs/reference/frame/Frame.Filter.md) · [`Frame.where`](/foldy/docs/reference/frame/Frame.where.md) · [`Frame.Fields`](/foldy/docs/reference/frame/Frame.Fields.md) · [`Frame.Expr`](/foldy/docs/reference/frame/Frame.Expr.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/frame.ts#L132)
