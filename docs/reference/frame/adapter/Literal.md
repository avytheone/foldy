# Literal

`@foldy/frame/adapter` · type

The supported scalar constants. Null is a literal. Undefined can occur when reading an optional field but cannot be supplied as a constant.

```ts
import type { Literal } from "@foldy/frame/adapter"
```

## TypeScript

```ts
type Literal = Ordered | boolean | null;
```

### Supporting types

```ts
type Ordered = number | bigint | string;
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

[`Frame.literal`](/foldy/docs/reference/frame/Frame.literal.md) · [`ScalarNode`](/foldy/docs/reference/frame/adapter/ScalarNode.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/internal/expression.ts#L4)
