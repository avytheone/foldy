# expr.asString

`@foldy/frame` · member

Convert a scalar to text. A missing value stays null.

```ts
import { Frame } from "@foldy/frame"
```

`expr: Frame.Expr<A, P>` · [`Frame.Expr`](/foldy/docs/reference/frame/Frame.Expr.md)

```text
$.x.asString()
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const data = Frame.fromRows([{ x: 0 }, { x: 4 }, { x: null }])
const plan = data.pipe(Frame.select($ => ({
  result: $.x.asString(),
})))

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Expected output

```json
[{"result":"0"},{"result":"4"},{"result":null}]
```

## Behavior

Local conversion uses JavaScript `String`. Exact fractions are rounded to binary64 first. Use a presentation formatter after collection for currency or locale-specific text.

## TypeScript

```ts
<L extends Cell>(this: Expr<L, P>): Expr<string | NullIf<L>, P>
```

### Supporting types

```ts
type Cell = Literal | undefined;
```

```ts
type NullIf<A> = null extends A ? null : undefined extends A ? null : never;
```

## See also

- [Expressions](/foldy/docs/expressions.md)

[`Frame.Expr`](/foldy/docs/reference/frame/Frame.Expr.md) · [`expr.toFloat64`](/foldy/docs/reference/frame/expr.toFloat64.md) · [`expr.fillNull`](/foldy/docs/reference/frame/expr.fillNull.md) · [`Literal`](/foldy/docs/reference/frame/adapter/Literal.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/expr.ts#L139)
