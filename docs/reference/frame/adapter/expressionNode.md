# expressionNode

`@foldy/frame/adapter` · value

The symbol key for reading an expression’s tree. Use it when translating operators in a backend. Preserve scope and phase checks.

```ts
import { expressionNode } from "@foldy/frame/adapter"
```

## TypeScript

```ts
typeof expressionNode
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

[`ScalarNode`](/foldy/docs/reference/frame/adapter/ScalarNode.md) · [`Frame.Expr`](/foldy/docs/reference/frame/Frame.Expr.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/internal/expression.ts#L1)
