# calculation

`@foldy/stats/adapter` · function

Откладывает синхронный расчёт до запуска Effect. Выброшенная `StatsError` попадает в типизированный канал ошибок. Остальные исключения остаются дефектами. Сервисы и исполнитель не требуются.

```ts
import { calculation } from "@foldy/stats/adapter"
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
<A>(run: () => A): Effect.Effect<A, StatsError, never>
```

## См. также

- [Свой адаптер](/foldy/ru/docs/adapters.md)

[`fail`](/foldy/ru/docs/reference/stats/adapter/fail.md) · [`result`](/foldy/ru/docs/reference/stats/adapter/result.md) · [`StatsError`](/foldy/ru/docs/reference/stats/StatsError.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/error.ts#L19)
