# Text

`@foldy/frame` · namespace

Строит текстовые выражения для столбцов и сводок. Передайте функции выражение поля.

```ts
import { Text } from "@foldy/frame"
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame, Text } from "@foldy/frame"

const rows = Frame.fromRows([{ sku: " ß " }, { sku: " " }, { sku: null }])
const plan = rows.pipe(Frame.select($ => {
  const clean = Text.trim($.sku)
  return { upper: Text.upper(clean), lower: Text.lower(clean) }
}))
console.log(JSON.stringify(await Effect.runPromise(Frame.collect(plan).pipe(Effect.provide(Frame.local)))))
```

Результат

```json
[{"upper":"SS","lower":"ß"},{"upper":"","lower":""},{"upper":null,"lower":null}]
```

## TypeScript

[`Text.trim`](/foldy/ru/docs/reference/frame/Text.trim.md) · [`Text.upper`](/foldy/ru/docs/reference/frame/Text.upper.md) · [`Text.lower`](/foldy/ru/docs/reference/frame/Text.lower.md)

## См. также

- [Выражения](/foldy/ru/docs/expressions.md)

[`Text.trim`](/foldy/ru/docs/reference/frame/Text.trim.md) · [`Text.upper`](/foldy/ru/docs/reference/frame/Text.upper.md) · [`Text.lower`](/foldy/ru/docs/reference/frame/Text.lower.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/text.ts#L1)
