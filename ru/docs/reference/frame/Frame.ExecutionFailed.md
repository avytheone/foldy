# Frame.ExecutionFailed

`@foldy/frame` · class

Ошибка исполнителя или драйвера. Исходная причина доступна в `cause` для диагностики.

```ts
import { Frame } from "@foldy/frame"
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Parquet } from "@foldy/io"
import { Polars } from "@foldy/polars"

const path = "package.json" // JSON ≠ Parquet
const file = Parquet.scan<{ x: number }>(path, { x: true })
const failure = Frame.collect(file).pipe(
  Effect.flip, Effect.provide(Polars.layerReadOnly),
)
const error = await Effect.runPromise(failure)
console.log(JSON.stringify(error instanceof Frame.ExecutionFailed && error._tag))
```

Результат

```json
"ExecutionFailed"
```

## Поведение

Драйвер Polars может не загрузиться при сборке слоя. Отсутствие или нечитаемость файла Parquet обнаружится позже при выполнении. В примере файл JSON намеренно читается как Parquet. Проверьте путь, формат файла и доступность драйвера перед решением о повторе.

## TypeScript

```ts
new (args: { readonly cause: unknown; }): ExecutionFailed
```

```ts
message: string
cause: unknown
_tag: "ExecutionFailed"
```

- [`Frame.ExecutionFailed._tag`](/foldy/ru/docs/reference/frame/Frame.ExecutionFailed/#member-_tag) — По этому полю `Effect.catchTag` выбирает обработчик. Используйте литерал из типа.
- [`Frame.ExecutionFailed.message`](/foldy/ru/docs/reference/frame/Frame.ExecutionFailed/#member-message) — Текст для диагностики. В программе выбирайте обработчик по тегу и структурированным полям.
- [`Frame.ExecutionFailed.cause`](/foldy/ru/docs/reference/frame/Frame.ExecutionFailed/#member-cause) — Исходная ошибка. Перед разбором уточните тип значения. В нём могут быть входные данные или локальные пути.

### Другие пути импорта

- `import type { ExecutionFailed } from "@foldy/frame/adapter"` · `ExecutionFailed`

## Диагностика

- [`Frame.ExecutionFailed`](/foldy/ru/docs/troubleshooting/#Frame.ExecutionFailed) — Изучите `cause` в доверенной среде диагностики. Проверьте формат файла и установку исполнителя.

## См. также

- [Polars и Parquet](/foldy/ru/docs/polars.md)

[`Frame.check`](/foldy/ru/docs/reference/frame/Frame.check.md) · [`Frame.Failure`](/foldy/ru/docs/reference/frame/Frame.Failure.md) · [`SourceError`](/foldy/ru/docs/reference/io/SourceError.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/errors.ts#L24)
