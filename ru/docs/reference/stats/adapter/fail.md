# fail

`@foldy/stats/adapter` · function

Синхронно выбрасывает `StatsError` с причиной и сообщением. Используйте внутри `calculation`, чтобы передать ожидаемую ошибку через Effect.

```ts
import { fail } from "@foldy/stats/adapter"
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { calculation, fail } from "@foldy/stats/adapter"

const read = calculation(() => fail("InvalidArgument", "Unknown unit")).pipe(
  Effect.catchTag("StatsError", e => Effect.succeed(e.reason)),
)
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Результат

```json
"InvalidArgument"
```

## TypeScript

```ts
(reason: StatsErrorReason, message: string): never
```

## См. также

- [Свой адаптер](/foldy/ru/docs/adapters.md)

[`calculation`](/foldy/ru/docs/reference/stats/adapter/calculation.md) · [`StatsErrorReason`](/foldy/ru/docs/reference/stats/StatsErrorReason.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/error.ts#L14)
