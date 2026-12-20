# validateTime

`@foldy/frame/adapter` · function

Проверяет параметры узла времени и возвращает шаблон с режимом разбора либо форматтер даты. Синхронно выбрасывает `InvalidPlan`. Шаблон проверяет только запись. Исполнителю нужно дополнительно проверить календарь.

```ts
import { validateTime } from "@foldy/frame/adapter"
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Frame, Time } from "@foldy/frame"
import { expressionNode, validateTime } from "@foldy/frame/adapter"

const node = Time.parseDate(Frame.literal("2024-02-29"))[expressionNode]
if (node._tag === "Time") console.log(JSON.stringify(validateTime(node).operator))
```

Результат

```json
"parseDate"
```

## TypeScript

```ts
(node: TimeNode): { readonly operator: "parseDate" | "parseInstant"; readonly onInvalid: "null" | "fail"; readonly pattern: RegExp; readonly formatter?: never; } | { readonly operator: "localDate"; readonly formatter: Intl.DateTimeFormat; readonly onInvalid?: never; readonly pattern?: never; }
```

### Типы из сигнатуры

```ts
type TimeNode = Extract<ScalarNode, {
    _tag: "Time";
}>;
```

## См. также

- [Свой адаптер](/foldy/ru/docs/adapters.md)

[`ScalarNode`](/foldy/ru/docs/reference/frame/adapter/ScalarNode.md) · [`Time.parseDate`](/foldy/ru/docs/reference/frame/Time.parseDate.md) · [`Time.parseInstant`](/foldy/ru/docs/reference/frame/Time.parseInstant.md) · [`Time.localDate`](/foldy/ru/docs/reference/frame/Time.localDate.md) · [`Frame.InvalidPlan`](/foldy/ru/docs/reference/frame/Frame.InvalidPlan.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/internal/time.ts#L14)
