# Frame.OutputLimitExceeded

`@foldy/frame` · class

Результат превысил `maxRows`. Чтение завершается без частичного массива. В ошибке хранится заданный предел, точное число строк неизвестно.

```ts
import { Frame } from "@foldy/frame"
```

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

Проверьте, не умножило ли соединение число строк. Если для задачи достаточно начала результата, примените `Frame.preview`. Пустой результат укладывается в нулевой предел.

## TypeScript

```ts
new (args: { readonly maxRows: number; }): OutputLimitExceeded
```

```ts
message: string
_tag: "OutputLimitExceeded"
maxRows: number
```

- [`Frame.OutputLimitExceeded._tag`](/foldy/ru/docs/reference/frame/Frame.OutputLimitExceeded/#member-_tag) — По этому полю `Effect.catchTag` выбирает обработчик. Используйте литерал из типа.
- [`Frame.OutputLimitExceeded.message`](/foldy/ru/docs/reference/frame/Frame.OutputLimitExceeded/#member-message) — Текст для диагностики. В программе выбирайте обработчик по тегу и структурированным полям.
- [`Frame.OutputLimitExceeded.maxRows`](/foldy/ru/docs/reference/frame/Frame.OutputLimitExceeded/#member-maxRows) — Лимит, заданный при вызове. Фактическое число строк может быть любым числом выше лимита.

### Другие пути импорта

- `import type { OutputLimitExceeded } from "@foldy/frame/adapter"` · `OutputLimitExceeded`

## Диагностика

- [`Frame.OutputLimitExceeded`](/foldy/ru/docs/troubleshooting/#Frame.OutputLimitExceeded) — Результат превысил `maxRows`. Используйте `Frame.preview` для первых строк или [обработайте данные по частям](/foldy/ru/docs/large-inputs.md).

## См. также

- [Обработать большой вход по частям](/foldy/ru/docs/large-inputs.md)

[`Frame.CollectOptions`](/foldy/ru/docs/reference/frame/Frame.CollectOptions.md) · [`Frame.preview`](/foldy/ru/docs/reference/frame/Frame.preview.md) · [`Frame.limit`](/foldy/ru/docs/reference/frame/Frame.limit.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/errors.ts#L20)
