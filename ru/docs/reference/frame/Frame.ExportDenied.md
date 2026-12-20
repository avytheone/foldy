# Frame.ExportDenied

`@foldy/frame` · class

Политика исполнителя запрещает такую выгрузку. Причина описана в `message`.

```ts
import { Frame } from "@foldy/frame"
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect, Layer } from "effect"
import { Frame } from "@foldy/frame"

const policy = Frame.Executor.make({
  check: () => Effect.void,
  execute: () => Effect.fail(new Frame.ExportDenied({ message: "private" })),
})
const read = Frame.collect(Frame.fromRows([{ x: 1 }])).pipe(
  Effect.flip,
  Effect.provide(Layer.succeed(Frame.Executor, policy)),
)
console.log(JSON.stringify((await Effect.runPromise(read))._tag))
```

Результат

```json
"ExportDenied"
```

## Поведение

Успех `Frame.check` не даёт разрешения на выгрузку. Например, `Polars.layerReadOnly` разрешает поддерживаемое чтение и отклоняет запись до открытия входа. Выберите разрешённый способ получения результата.

## TypeScript

```ts
new (args: { readonly message: string; }): ExportDenied
```

```ts
message: string
_tag: "ExportDenied"
```

- [`Frame.ExportDenied._tag`](/foldy/ru/docs/reference/frame/Frame.ExportDenied/#member-_tag) — По этому полю `Effect.catchTag` выбирает обработчик. Используйте литерал из типа.
- [`Frame.ExportDenied.message`](/foldy/ru/docs/reference/frame/Frame.ExportDenied/#member-message) — Текст для диагностики. В программе выбирайте обработчик по тегу и структурированным полям.

### Другие пути импорта

- `import type { ExportDenied } from "@foldy/frame/adapter"` · `ExportDenied`

## Диагностика

- [`Frame.ExportDenied`](/foldy/ru/docs/troubleshooting/#Frame.ExportDenied) — Выбранный исполнитель запрещает запись. Проверьте политику выгрузки приложения.

## См. также

- [Свой адаптер](/foldy/ru/docs/adapters.md)

- [Разрешить статистику и запретить выгрузку](/foldy/ru/docs/examples/frame/executor-errors.md)

[`Frame.write`](/foldy/ru/docs/reference/frame/Frame.write.md) · [`Polars.layerReadOnly`](/foldy/ru/docs/reference/polars/Polars.layerReadOnly.md) · [`Frame.UnsupportedOperation`](/foldy/ru/docs/reference/frame/Frame.UnsupportedOperation.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/errors.ts#L14)
