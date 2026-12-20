# validateWindowNode

`@foldy/frame/adapter` · function

Сверяет владельца оконного узла с владельцем операции и проверяет положительное смещение `lag` и `lead` по строкам. Исполнитель отдельно проверяет режим окна и область видимости аргумента.

```ts
import { validateWindowNode } from "@foldy/frame/adapter"
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { validateWindowNode, type ScalarNode } from "@foldy/frame/adapter"

const owner = Symbol()
const node: ScalarNode = { _tag: "Window", operator: "rowNumber", owner }
validateWindowNode(node, owner)
console.log(JSON.stringify(node.operator))
```

Результат

```json
"rowNumber"
```

## Поведение

Синхронная проверка. Неверные параметры вызывают исключение `Frame.InvalidPlan` даже без строк. Исполнитель должен перенести его в канал ошибок Effect. Данные здесь не проверяются.

## TypeScript

```ts
(node: WindowNode, owner: symbol): void
```

### Типы из сигнатуры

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

## См. также

- [Свой адаптер](/foldy/ru/docs/adapters.md)

[`Frame.window`](/foldy/ru/docs/reference/frame/Frame.window.md) · [`LagWindow`](/foldy/ru/docs/reference/frame/adapter/LagWindow.md) · [`ScalarNode`](/foldy/ru/docs/reference/frame/adapter/ScalarNode.md) · [`Operation`](/foldy/ru/docs/reference/frame/adapter/Operation.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/internal/window.ts#L24)
