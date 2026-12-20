# ExprValue

`@foldy/frame/adapter` · type

Extract the value type from a row or group expression. A plain literal passes through unchanged. Useful for inferring the output of a projection.

```ts
import type { ExprValue } from "@foldy/frame/adapter"
```

## TypeScript

```ts
type ExprValue<A> = A extends Expr<infer V, ExprPhase> ? V : A;
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Frame } from "@foldy/frame"
import {
  expressionNode, type Literal, type ScalarNode, type ExprValue,
} from "@foldy/frame/adapter"

const n = 4 satisfies Literal
const expr = Frame.literal(n)
const node: ScalarNode = expr[expressionNode]
const expected: ExprValue<typeof expr> = n
console.log(JSON.stringify([node._tag, expected]))
```

Expected output

```json
["Literal",4]
```

## See also

- [Writing an adapter](/foldy/docs/adapters.md)

[`Frame.Expr`](/foldy/docs/reference/frame/Frame.Expr.md) · [`Frame.select`](/foldy/docs/reference/frame/Frame.select.md) · [`Frame.ExprPhase`](/foldy/docs/reference/frame/Frame.ExprPhase.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/expr.ts#L153)
