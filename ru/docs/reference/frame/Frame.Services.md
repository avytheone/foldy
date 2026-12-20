# Frame.Services

`@foldy/frame` · type

Извлекает требования источника и декодера к контексту. Для выполнения дополнительно нужен `Frame.Executor`.

```ts
import type { Frame } from "@foldy/frame"
```

`Frame.Services`

## TypeScript

```ts
type Services<T> = T extends Frame<object, unknown, infer R> ? R : never;
```

### Другие пути импорта

- `import type { Services } from "@foldy/frame/adapter"` · `Services`

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Context, Effect } from "effect"
import { Frame } from "@foldy/frame"

class Feed extends Context.Service<Feed, number>()("Feed") {}
const data = Frame.fromEffect(Effect.gen(function* () {
  const x = yield* Feed
  if (x < 0) return yield* Effect.fail("negative" as const)
  return [{ x }]
}))
type SourceError = Frame.Error<typeof data>      // "negative"
type Services = Frame.Services<typeof data>      // Feed

const read = Frame.collect(data).pipe(
  Effect.provideService(Feed, 4),
  Effect.provide(Frame.local),
)
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Результат

```json
[{"x":4}]
```

## Поведение

Для массива без декодера здесь будет `never`. Для пути к CSV нужна файловая система. У двух входов требования объединяются в тип-объединение. При запуске нужны сервисы обеих сторон.

Для `Frame.Grouped` тип `Frame.Services` даёт `never` даже у файлового источника. Проверяйте требования до `Frame.groupBy` или после `Frame.summarize`.

## См. также

- [Ошибки и требования в Effect](/foldy/ru/docs/effect-and-errors.md)

[`Frame.Error`](/foldy/ru/docs/reference/frame/Frame.Error.md) · [`Frame.Executor`](/foldy/ru/docs/reference/frame/Frame.Executor.md) · [`Frame.local`](/foldy/ru/docs/reference/frame/Frame.local.md) · [`Frame.Grouped`](/foldy/ru/docs/reference/frame/Frame.Grouped.md) · [`Frame`](/foldy/ru/docs/reference/frame/Frame.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/frame.ts#L23)
