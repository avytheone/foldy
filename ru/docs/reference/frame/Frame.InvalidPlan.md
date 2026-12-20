# Frame.InvalidPlan

`@foldy/frame` · class

План или его параметры некорректны. Прочитайте `message` и исправьте план перед повторным запуском.

```ts
import { Frame } from "@foldy/frame"
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const data = Frame.fromRows([{ x: 0 }])
const failure = Frame.check(data.pipe(Frame.limit(-1))).pipe(
  Effect.flip,
  Effect.provide(Frame.local),
)
const error: Frame.Failure = await Effect.runPromise(failure)
console.log(JSON.stringify(error instanceof Frame.InvalidPlan && error._tag))
```

Результат

```json
"InvalidPlan"
```

## Поведение

Причиной может быть отрицательный лимит, выражение другого запроса или совпадение имён при соединении. Вызов `Frame.check` ловит известные структурные проблемы без чтения. При неизвестных столбцах конфликт может стать виден только при выполнении.

## TypeScript

```ts
new (args: { readonly message: string; }): InvalidPlan
```

```ts
message: string
_tag: "InvalidPlan"
```

- [`Frame.InvalidPlan._tag`](/foldy/ru/docs/reference/frame/Frame.InvalidPlan/#member-_tag) — По этому полю `Effect.catchTag` выбирает обработчик. Используйте литерал из типа.
- [`Frame.InvalidPlan.message`](/foldy/ru/docs/reference/frame/Frame.InvalidPlan/#member-message) — Текст для диагностики. В программе выбирайте обработчик по тегу и структурированным полям.

### Другие пути импорта

- `import type { InvalidPlan } from "@foldy/frame/adapter"` · `InvalidPlan`

## Диагностика

- [`Frame.InvalidPlan`](/foldy/ru/docs/troubleshooting/#Frame.InvalidPlan) — Посмотрите сообщение, параметры, конфликты выходных имён и выражения из чужой области. Попробуйте `Frame.check`.

## См. также

- [От плана к результату](/foldy/ru/docs/execution-model.md)

[`Frame.check`](/foldy/ru/docs/reference/frame/Frame.check.md) · [`Frame.DataViolation`](/foldy/ru/docs/reference/frame/Frame.DataViolation.md) · [`Frame.explain`](/foldy/ru/docs/reference/frame/Frame.explain.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/errors.ts#L3)
