# ExprValue

`@foldy/frame/adapter` · type

Извлекает тип значения из выражения строки или группы. Обычный литерал сохраняет свой тип. Полезно при выводе результата проекции.

```ts
import type { ExprValue } from "@foldy/frame/adapter"
```

## TypeScript

```ts
type ExprValue<A> = A extends Expr<infer V, ExprPhase> ? V : A;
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

[`Frame.Expr`](/foldy/ru/docs/reference/frame/Frame.Expr.md) · [`Frame.select`](/foldy/ru/docs/reference/frame/Frame.select.md) · [`Frame.ExprPhase`](/foldy/ru/docs/reference/frame/Frame.ExprPhase.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/expr.ts#L153)
