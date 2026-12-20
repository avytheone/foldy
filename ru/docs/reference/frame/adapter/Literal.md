# Literal

`@foldy/frame/adapter` · type

Допустимые скалярные константы. Значение `null` входит в набор. Значение `undefined` возможно при чтении необязательного поля, но его нельзя передать в качестве константы.

```ts
import type { Literal } from "@foldy/frame/adapter"
```

## TypeScript

```ts
type Literal = Ordered | boolean | null;
```

### Типы из сигнатуры

```ts
type Ordered = number | bigint | string;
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

[`Frame.literal`](/foldy/ru/docs/reference/frame/Frame.literal.md) · [`ScalarNode`](/foldy/ru/docs/reference/frame/adapter/ScalarNode.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/internal/expression.ts#L4)
