# Frame.UnsupportedOperation

`@foldy/frame` · class

Выбранный исполнитель не поддерживает операцию из поля `operation`. Автоматического переключения нет.

```ts
import { Frame } from "@foldy/frame"
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const data = Frame.fromRows([{ x: 0 }])
const failure = Frame.write(data, Frame.fileTarget("parquet", "out.parquet")).pipe(
  Effect.flip,
  Effect.provide(Frame.local),
)
const error: Frame.Failure = await Effect.runPromise(failure)
console.log(JSON.stringify(error instanceof Frame.UnsupportedOperation ? error.operation : error._tag))
```

Результат

```json
"frame.write"
```

## Поведение

Проверьте источник и конечную операцию. Слой `Frame.local` читает массивы, но не умеет записывать Parquet напрямую. Polars работает с Parquet, но не выдаёт снимок или поток строк. Для смены исполнителя нужна поддержка всего плана.

## TypeScript

```ts
new (args: { readonly operation: string; }): UnsupportedOperation
```

```ts
message: string
_tag: "UnsupportedOperation"
operation: string
```

- [`Frame.UnsupportedOperation._tag`](/foldy/ru/docs/reference/frame/Frame.UnsupportedOperation/#member-_tag) — По этому полю `Effect.catchTag` выбирает обработчик. Используйте литерал из типа.
- [`Frame.UnsupportedOperation.message`](/foldy/ru/docs/reference/frame/Frame.UnsupportedOperation/#member-message) — Текст для диагностики. В программе выбирайте обработчик по тегу и структурированным полям.
- [`Frame.UnsupportedOperation.operation`](/foldy/ru/docs/reference/frame/Frame.UnsupportedOperation/#member-operation) — Название операции, об отсутствии поддержки которой сообщил выбранный исполнитель.

### Другие пути импорта

- `import type { UnsupportedOperation } from "@foldy/frame/adapter"` · `UnsupportedOperation`

## Диагностика

- [`Frame.UnsupportedOperation`](/foldy/ru/docs/troubleshooting/#Frame.UnsupportedOperation) — Прочитайте `operation`. Сверьте источник, шаги плана и итоговую операцию с [возможностями Polars](/foldy/ru/docs/polars.md).

## См. также

- [Polars и Parquet](/foldy/ru/docs/polars.md)

[`Frame.check`](/foldy/ru/docs/reference/frame/Frame.check.md) · [`Frame.Executor.make`](/foldy/ru/docs/reference/frame/Frame.Executor.make.md) · [`Frame.local`](/foldy/ru/docs/reference/frame/Frame.local.md) · [`Polars.layer`](/foldy/ru/docs/reference/polars/Polars.layer.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/errors.ts#L10)
