# Frame.CollectOptions

`@foldy/frame` · type

Задаёт верхнюю границу числа выходных строк при полном чтении. Без `maxRows` ограничения нет.

```ts
import type { Frame } from "@foldy/frame"
```

`Frame.CollectOptions`

## TypeScript

```ts
interface CollectOptions {
    readonly maxRows?: number;
}
```

- [`Frame.CollectOptions.maxRows`](/foldy/ru/docs/reference/frame/Frame.CollectOptions/#member-maxRows) — Неотрицательное безопасное целое. Без лимита сбор может занять всю доступную память. Лишняя строка даёт `Frame.OutputLimitExceeded` без частичного результата.

### Другие пути импорта

- `import type { CollectOptions } from "@foldy/frame/adapter"` · `CollectOptions`

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const plan = Frame.fromRows([{ id: 1 }, { id: 2 }])
const read = (options: Frame.CollectOptions) =>
  Frame.collect(plan, options).pipe(
    Effect.catchTag("OutputLimitExceeded", (e: Frame.OutputLimitExceeded) =>
      Effect.succeed({ overflow: e.maxRows })),
  )
const both = Effect.all([read({ maxRows: 2 }), read({ maxRows: 1 })])
const results = await Effect.runPromise(
  both.pipe(Effect.provide(Frame.local)),
)
console.log(JSON.stringify(results))
```

Результат

```json
[[{"id":1},{"id":2}],{"overflow":1}]
```

## Поведение

Используйте неотрицательное целое в безопасном диапазоне. Ровно столько строк допустимо. Ещё одна даёт `Frame.OutputLimitExceeded`. Предел не ограничивает размер предыдущих соединений или множеств.

## См. также

- [Обработать большой вход по частям](/foldy/ru/docs/large-inputs.md)

[`Frame.collect`](/foldy/ru/docs/reference/frame/Frame.collect.md) · [`Frame.OutputLimitExceeded`](/foldy/ru/docs/reference/frame/Frame.OutputLimitExceeded.md) · [`Frame.preview`](/foldy/ru/docs/reference/frame/Frame.preview.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/execution.ts#L13)
