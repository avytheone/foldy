# validateWindowNode

`@foldy/frame/adapter` · function

Check the window leaf against the enclosing operation’s owner and validate the positive row offset of `lag` and `lead`. The executor checks the frame mode and the scope of any operand separately.

```ts
import { validateWindowNode } from "@foldy/frame/adapter"
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { validateWindowNode, type ScalarNode } from "@foldy/frame/adapter"

const owner = Symbol()
const node: ScalarNode = { _tag: "Window", operator: "rowNumber", owner }
validateWindowNode(node, owner)
console.log(JSON.stringify(node.operator))
```

Expected output

```json
"rowNumber"
```

## Behavior

Synchronous validation. Invalid options throw `Frame.InvalidPlan` even without rows. An executor must translate this exception into its Effect error channel. The check cannot examine the data.

## TypeScript

```ts
(node: WindowNode, owner: symbol): void
```

### Supporting types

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

## See also

- [Writing an adapter](/foldy/docs/adapters.md)

[`Frame.window`](/foldy/docs/reference/frame/Frame.window.md) · [`LagWindow`](/foldy/docs/reference/frame/adapter/LagWindow.md) · [`ScalarNode`](/foldy/docs/reference/frame/adapter/ScalarNode.md) · [`Operation`](/foldy/docs/reference/frame/adapter/Operation.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/internal/window.ts#L24)
