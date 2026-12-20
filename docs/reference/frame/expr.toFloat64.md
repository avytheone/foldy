# expr.toFloat64

`@foldy/frame` · member

Round the current numeric expression to binary64 before further operations. Keeps undefined and null distinct locally.

```ts
import { Frame } from "@foldy/frame"
```

`expr: Frame.Expr<A, P>` · [`Frame.Expr`](/foldy/docs/reference/frame/Frame.Expr.md)

```text
$.x.div(3).toFloat64()
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const data = Frame.fromRows([{ x: 0 }, { x: 4 }, { x: null }])
const plan = data.pipe(Frame.select($ => ({
  result: $.x.div(3).toFloat64(),
})))

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Expected output

```json
[{"result":0},{"result":1.3333333333333333},{"result":null}]
```

## Behavior

Useful for choosing the rounding point in an exact local plan. Ordinary numbers are already binary64. A later exact operation starts from the rounded number.

## TypeScript

```ts
<L extends Numeric>(this: Expr<L, P>): Expr<number | Extract<L, Missing>, P>
```

### Supporting types

```ts
type Numeric = number | Missing;
```

```ts
type Missing = null | undefined;
```

## See also

- [Expressions](/foldy/docs/expressions.md)

[`Frame.Expr`](/foldy/docs/reference/frame/Frame.Expr.md) · [`Frame.withArithmetic`](/foldy/docs/reference/frame/Frame.withArithmetic.md) · [`expr.asString`](/foldy/docs/reference/frame/expr.asString.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/expr.ts#L120)
