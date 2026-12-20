# validateTime

`@foldy/frame/adapter` · function

Check the static settings of a time node. Returns its anchored pattern and policy or its date formatter. Throws `InvalidPlan` synchronously. The pattern checks syntax only. Validate the calendar as well.

```ts
import { validateTime } from "@foldy/frame/adapter"
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Frame, Time } from "@foldy/frame"
import { expressionNode, validateTime } from "@foldy/frame/adapter"

const node = Time.parseDate(Frame.literal("2024-02-29"))[expressionNode]
if (node._tag === "Time") console.log(JSON.stringify(validateTime(node).operator))
```

Expected output

```json
"parseDate"
```

## TypeScript

```ts
(node: TimeNode): { readonly operator: "parseDate" | "parseInstant"; readonly onInvalid: "null" | "fail"; readonly pattern: RegExp; readonly formatter?: never; } | { readonly operator: "localDate"; readonly formatter: Intl.DateTimeFormat; readonly onInvalid?: never; readonly pattern?: never; }
```

### Supporting types

```ts
type TimeNode = Extract<ScalarNode, {
    _tag: "Time";
}>;
```

## See also

- [Writing an adapter](/foldy/docs/adapters.md)

[`ScalarNode`](/foldy/docs/reference/frame/adapter/ScalarNode.md) · [`Time.parseDate`](/foldy/docs/reference/frame/Time.parseDate.md) · [`Time.parseInstant`](/foldy/docs/reference/frame/Time.parseInstant.md) · [`Time.localDate`](/foldy/docs/reference/frame/Time.localDate.md) · [`Frame.InvalidPlan`](/foldy/docs/reference/frame/Frame.InvalidPlan.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/internal/time.ts#L14)
