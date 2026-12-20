# Frame.ExpiredMaterialization

`@foldy/frame` · class

Попытка чтения снимка после закрытия его области. Дополнительных данных у ошибки нет.

```ts
import { Frame } from "@foldy/frame"
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const plan = Frame.fromRows([{ x: 1 }])
const check = Effect.gen(function* () {
  const expired = yield* Effect.scoped(Frame.materialize(plan))
  const error = yield* Effect.flip(Frame.collect(expired))
  return error instanceof Frame.ExpiredMaterialization && error._tag
})
const run = check.pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(run)))
```

Результат

```json
"ExpiredMaterialization"
```

## Поведение

В примере снимок намеренно вынесен наружу. Перенесите `Frame.collect` внутрь области или примените `Frame.withMaterialized`. План или поток, построенный от снимка, тоже может сохранить устаревшую ссылку.

## TypeScript

```ts
new (args: void): ExpiredMaterialization
```

```ts
message: string
_tag: "ExpiredMaterialization"
```

- [`Frame.ExpiredMaterialization._tag`](/foldy/ru/docs/reference/frame/Frame.ExpiredMaterialization/#member-_tag) — По этому полю `Effect.catchTag` выбирает обработчик. Используйте литерал из типа.
- [`Frame.ExpiredMaterialization.message`](/foldy/ru/docs/reference/frame/Frame.ExpiredMaterialization/#member-message) — Текст для диагностики. В программе выбирайте обработчик по тегу и структурированным полям.

### Другие пути импорта

- `import type { ExpiredMaterialization } from "@foldy/frame/adapter"` · `ExpiredMaterialization`

## Диагностика

- [`Frame.ExpiredMaterialization`](/foldy/ru/docs/troubleshooting/#Frame.ExpiredMaterialization) — Прочитайте зависимый запрос внутри `Frame.withMaterialized`.

## См. также

- [Потоки и снимки](/foldy/ru/docs/streams-and-snapshots.md)

[`Frame.materialize`](/foldy/ru/docs/reference/frame/Frame.materialize.md) · [`Frame.withMaterialized`](/foldy/ru/docs/reference/frame/Frame.withMaterialized.md) · [`Frame.Materialized`](/foldy/ru/docs/reference/frame/Frame.Materialized.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/errors.ts#L28)
