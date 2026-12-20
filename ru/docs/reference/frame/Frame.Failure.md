# Frame.Failure

`@foldy/frame` · type

Объединение ошибок, добавляемых исполнением. Выбирайте обработчик в Effect по `_tag`. Ошибки источника и приёмника сохраняют свои типы.

```ts
import type { Frame } from "@foldy/frame"
```

`Frame.Failure`

## TypeScript

```ts
type FrameError = InvalidPlan | DataViolation | UnsupportedOperation | ExportDenied | OutputLimitExceeded | ExecutionFailed | ExpiredMaterialization | TargetExists;
```

```ts
message: string
_tag: "ExpiredMaterialization" | "InvalidPlan" | "DataViolation" | "UnsupportedOperation" | "ExportDenied" | "OutputLimitExceeded" | "ExecutionFailed" | "TargetExists"
```

- [`Frame.Failure._tag`](/foldy/ru/docs/reference/frame/Frame.Failure/#member-_tag) — По этому полю `Effect.catchTag` выбирает обработчик. Используйте литерал из типа.
- [`Frame.Failure.message`](/foldy/ru/docs/reference/frame/Frame.Failure/#member-message) — Текст для диагностики. В программе выбирайте обработчик по тегу и структурированным полям.

### Другие пути импорта

- `import type { Failure } from "@foldy/frame/adapter"` · `Failure`

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const data = Frame.fromRows([{ x: 0 }])
const failure = Frame.collect(Frame.select(data, $ => ({ bad: $.x.div(0) }))).pipe(
  Effect.flip,
  Effect.provide(Frame.local),
)
const error: Frame.Failure = await Effect.runPromise(failure)
console.log(JSON.stringify(error instanceof Frame.DataViolation ? error.rule : error._tag))
```

Результат

```json
"division-by-zero"
```

## Поведение

Тип `Frame.Error<typeof plan>` описывает только источник. Чтение добавляет это объединение, в сигнатурах оно называется `FrameError`. В тесте `Effect.flip` извлекает ожидаемую ошибку. При успешном чтении весь массив строк попадёт в канал ошибок перевёрнутого Effect. Тот же тип ошибки получит внешний `Effect.gen` при вызове через `yield*`. Если допустимы оба исхода, используйте `Effect.catchTag` или `Effect.result`.

## Диагностика

- [`Frame.InvalidPlan`](/foldy/ru/docs/troubleshooting/#Frame.InvalidPlan) — Посмотрите сообщение, параметры, конфликты выходных имён и выражения из чужой области. Попробуйте `Frame.check`.
- [`Frame.UnsupportedOperation`](/foldy/ru/docs/troubleshooting/#Frame.UnsupportedOperation) — Прочитайте `operation`. Сверьте источник, шаги плана и итоговую операцию с [возможностями Polars](/foldy/ru/docs/polars.md).
- [`Frame.OutputLimitExceeded`](/foldy/ru/docs/troubleshooting/#Frame.OutputLimitExceeded) — Результат превысил `maxRows`. Используйте `Frame.preview` для первых строк или [обработайте данные по частям](/foldy/ru/docs/large-inputs.md).
- [`Frame.ExpiredMaterialization`](/foldy/ru/docs/troubleshooting/#Frame.ExpiredMaterialization) — Прочитайте зависимый запрос внутри `Frame.withMaterialized`.
- [`Frame.ExportDenied`](/foldy/ru/docs/troubleshooting/#Frame.ExportDenied) — Выбранный исполнитель запрещает запись. Проверьте политику выгрузки приложения.
- [`Frame.TargetExists`](/foldy/ru/docs/troubleshooting/#Frame.TargetExists) — Выберите новый путь или явно разрешите замену. Повтор в режиме создания снова приведёт к конфликту.
- [`Frame.ExecutionFailed`](/foldy/ru/docs/troubleshooting/#Frame.ExecutionFailed) — Изучите `cause` в доверенной среде диагностики. Проверьте формат файла и установку исполнителя.

## См. также

- [Найти причину ошибки запроса](/foldy/ru/docs/troubleshooting.md)

[`Frame.Error`](/foldy/ru/docs/reference/frame/Frame.Error.md) · [`Frame.InvalidPlan`](/foldy/ru/docs/reference/frame/Frame.InvalidPlan.md) · [`Frame.DataViolation`](/foldy/ru/docs/reference/frame/Frame.DataViolation.md) · [`Frame.UnsupportedOperation`](/foldy/ru/docs/reference/frame/Frame.UnsupportedOperation.md) · [`Frame.ExportDenied`](/foldy/ru/docs/reference/frame/Frame.ExportDenied.md) · [`Frame.OutputLimitExceeded`](/foldy/ru/docs/reference/frame/Frame.OutputLimitExceeded.md) · [`Frame.ExecutionFailed`](/foldy/ru/docs/reference/frame/Frame.ExecutionFailed.md) · [`Frame.ExpiredMaterialization`](/foldy/ru/docs/reference/frame/Frame.ExpiredMaterialization.md) · [`Frame.TargetExists`](/foldy/ru/docs/reference/frame/Frame.TargetExists.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/errors.ts#L33)
