# Frame.Error

`@foldy/frame` · type

Извлекает ошибки источника из типа фрейма. Даже при `Frame.Error<typeof plan>` равном `never` выполнение запроса может завершиться ошибкой.

```ts
import type { Frame } from "@foldy/frame"
```

`Frame.Error`

## TypeScript

```ts
type Error<T> = T extends Frame<object, infer E, unknown> ? E : never;
```

### Другие пути импорта

- `import type { Error } from "@foldy/frame/adapter"` · `Error`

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

Ошибка декодирования попадёт сюда. Неуникальный ключ, обнаруженный соединением, относится к `Frame.Failure`. При чтении в приёмник добавляются и его ошибки.

Для промежуточного `Frame.Grouped` тип `Frame.Error` даёт `never`. Чтобы увидеть сохранённый тип ошибок, проверьте вход или результат `Frame.summarize`.

## См. также

- [Ошибки и требования в Effect](/foldy/ru/docs/effect-and-errors.md)

[`Frame.Services`](/foldy/ru/docs/reference/frame/Frame.Services.md) · [`Frame.Failure`](/foldy/ru/docs/reference/frame/Frame.Failure.md) · [`Frame.collect`](/foldy/ru/docs/reference/frame/Frame.collect.md) · [`Frame.Grouped`](/foldy/ru/docs/reference/frame/Frame.Grouped.md) · [`Frame`](/foldy/ru/docs/reference/frame/Frame.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/frame.ts#L21)
