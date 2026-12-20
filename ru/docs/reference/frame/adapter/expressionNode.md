# expressionNode

`@foldy/frame/adapter` · value

Ключ-символ для чтения дерева выражения. Используйте при переводе операций в исполнителе. Сохраняйте проверки области и фазы.

```ts
import { expressionNode } from "@foldy/frame/adapter"
```

## TypeScript

```ts
typeof expressionNode
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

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

Результат

```json
["Literal",4]
```

## См. также

- [Свой адаптер](/foldy/ru/docs/adapters.md)

[`ScalarNode`](/foldy/ru/docs/reference/frame/adapter/ScalarNode.md) · [`Frame.Expr`](/foldy/ru/docs/reference/frame/Frame.Expr.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/internal/expression.ts#L1)
