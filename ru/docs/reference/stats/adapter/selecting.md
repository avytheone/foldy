# selecting

`@foldy/stats/adapter` · function

Запускает синхронный селектор. Сохраняет существующие ошибки `StatsError`. Другие исключения оборачивает в `SelectorFailed` с исходной причиной и именем роли. Используйте `calculation` для обработки через Effect.

```ts
import { selecting } from "@foldy/stats/adapter"
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { rowExpressionScope } from "@foldy/frame/adapter"
import { calculation, selecting } from "@foldy/stats/adapter"

const { fields } = rowExpressionScope<{ seconds: number }>()
const duration = (unit: string) => selecting("duration", () => {
  if (unit === "s") return fields.seconds
  if (unit === "min") return fields.seconds.div(60)
  throw new RangeError("Unknown time unit")
})
const attempt = calculation(() => duration("days"))
const error = await Effect.runPromise(Effect.flip(attempt))
console.log(JSON.stringify([error.reason, error.cause instanceof RangeError]))
```

Результат

```json
["SelectorFailed",true]
```

## TypeScript

```ts
<B>(name: string, run: () => B): B
```

## См. также

- [Свой адаптер](/foldy/ru/docs/adapters.md)

[`column`](/foldy/ru/docs/reference/stats/adapter/column.md) · [`calculation`](/foldy/ru/docs/reference/stats/adapter/calculation.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/internal/columns.ts#L61)
