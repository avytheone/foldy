# ScalarNode

`@foldy/frame/adapter` · type

Дерево литералов, полей, операций, условий, агрегатов и оконных выражений. Выбирайте ветвь по `_tag` и обходите вложенные узлы рекурсивно.

```ts
import type { ScalarNode } from "@foldy/frame/adapter"
```

## TypeScript

```ts
type ScalarNode = FieldNode | AggregateNode | WindowNode | {
    readonly _tag: "Time";
    readonly operator: "parseDate" | "parseInstant";
    readonly onInvalid: "fail" | "null";
    readonly value: ScalarNode;
} | {
    readonly _tag: "Time";
    readonly operator: "localDate";
    readonly timeZone: string;
    readonly value: ScalarNode;
} | {
    readonly _tag: "Literal";
    readonly value: Literal;
} | {
    readonly _tag: "IsIn";
    readonly value: ScalarNode;
    readonly values: ReadonlyArray<Exclude<Literal, null>>;
} | {
    readonly _tag: "Unary";
    readonly operator: UnaryOperator;
    readonly value: ScalarNode;
} | {
    readonly _tag: "Binary";
    readonly operator: BinaryOperator;
    readonly left: ScalarNode;
    readonly right: ScalarNode;
} | {
    readonly _tag: "IfElse";
    readonly when: ScalarNode;
    readonly then: ScalarNode;
    readonly otherwise: ScalarNode;
};
```

- [`ScalarNode._tag`](/foldy/ru/docs/reference/frame/adapter/ScalarNode/#member-_tag) — Сначала определите вид узла выражения, затем обходите операнды. Для унарных и бинарных узлов проверьте конкретную операцию.

### Типы из сигнатуры

```ts
type FieldNode = {
    readonly _tag: "Field";
    readonly scope: symbol;
    readonly key: string;
    readonly parent: FieldNode | undefined;
};
```

```ts
type AggregateNode = {
    readonly _tag: "Aggregate";
} & (MomentSpec | {
    readonly operator: "count";
} | {
    readonly operator: "countWhere" | "share" | "sum" | "mean" | "min" | "max";
    readonly value: ScalarNode;
} | {
    readonly operator: "nUnique";
    readonly value: ScalarNode;
    readonly includeNull: boolean;
} | {
    readonly operator: "weightedMean";
    readonly value: ScalarNode;
    readonly weight: ScalarNode;
} | ({
    readonly operator: "quantile";
    readonly value: ScalarNode;
} & QuantileSpec) | ({
    readonly operator: "histogram";
    readonly value: ScalarNode;
} & HistogramOptions));
```

```ts
type WindowNode = {
    readonly _tag: "Window";
    readonly owner: symbol;
} & ({
    readonly operator: "lag" | "lead";
    readonly value: ScalarNode;
    readonly offset: number;
} | {
    readonly operator: "forwardFill" | "backwardFill";
    readonly value: ScalarNode;
} | {
    readonly operator: "rowNumber";
} | {
    readonly operator: "max";
    readonly value: ScalarNode;
});
```

```ts
type UnaryOperator = "isNull" | "isNotNull" | "toFloat64" | "asString" | "exp" | "log" | "sqrt" | "trim" | "upper" | "lower" | "abs";
```

```ts
type BinaryOperator = "eq" | "gt" | "gte" | "lt" | "lte" | "and" | "or" | "add" | "sub" | "mul" | "div" | "ratio" | "fillNull";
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

[`expressionNode`](/foldy/ru/docs/reference/frame/adapter/expressionNode.md) · [`MomentSpec`](/foldy/ru/docs/reference/frame/adapter/MomentSpec.md) · [`QuantileSpec`](/foldy/ru/docs/reference/frame/adapter/QuantileSpec.md) · [`HistogramOptions`](/foldy/ru/docs/reference/stats/HistogramOptions.md) · [`Literal`](/foldy/ru/docs/reference/frame/adapter/Literal.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/internal/expression.ts#L53)
