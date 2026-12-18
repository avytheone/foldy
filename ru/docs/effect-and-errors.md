# Ошибки и требования в Effect

Транспортный сервис может быть недоступен, прислать повреждённую запись или ответить, что прибытий нет. Эти ситуации требуют разных действий. Если во всех трёх случаях вернуть пустой массив, во время сбоя отчёт может показать «опозданий нет».

## Одно чтение в трёх окружениях

Сервис `Feed` описывает чтение. Слой предоставляет реализацию. Запрос остаётся одним и тем же, а три небольшие реализации позволяют увидеть успех, сбой транспорта и некорректные данные.

```ts
import { Context, Data, Effect, Layer, Schema } from "effect"
import { Frame } from "@foldy/frame"

class Offline extends Data.TaggedError("Offline")<{}> {}
class Feed extends Context.Service<Feed, {
  read: Effect.Effect<unknown, Offline>
}>()("transport/Feed") {}

const source = Frame.fromEffect(Feed.use(s => s.read), {
  schema: Schema.Struct({ delay: Schema.Number }),
})
const read = Frame.collect(source).pipe(
  Effect.catchTag("Offline", () => Effect.succeed("retry later" as const)),
  Effect.catchTag("SchemaError", () => Effect.succeed("reject batch" as const)),
)
const run = (service: Feed["Service"]) =>
  read.pipe(Effect.provide(Layer.merge(Frame.local, Layer.succeed(Feed, service))))

const program = Effect.all([
  run({ read: Effect.succeed([{ delay: 7 }]) }),
  run({ read: Effect.fail(new Offline()) }),
  run({ read: Effect.succeed([{ delay: "?" }]) }),
])
console.log(JSON.stringify(await Effect.runPromise(program)))
```

```json
[[{"delay":7}],"retry later","reject batch"]
```

Две строки текста здесь нужны, чтобы различать ветви. В приложении можно вернуть размеченный результат или повторить запрос только при сбое транспорта. При ошибке схемы стоит проверить поставщика. Повторное чтение тех же байтов воспроизведёт ту же ошибку.

## Прочитайте два канала от источника до запуска

В `Effect.Effect<Success, Error, Requirements>` успешное значение возвращает `yield*`. Тип ошибки перечисляет ожидаемые сбои, доступные вызывающему коду для обработки. Требования перечисляют недостающие сервисы. Когда они сузились до `never`, программу можно запустить через `Effect.runPromise`. Необработанная ошибка всё ещё приведёт к отклонению промиса.

| Этап | Ожидаемые ошибки | Какие сервисы нужны |
| --- | --- | --- |
| Фрейм `source` | `Offline`, `Schema.SchemaError` | `Feed` |
| `Frame.check(source)` | `Frame.Failure` | `Frame.Executor` |
| `Frame.collect(source)` | Ошибки источника и `Frame.Failure` | `Feed` и `Frame.Executor` |
| `read` после обоих обработчиков | `Frame.Failure` | Те же два |
| `run(service)` | `Frame.Failure` | Никакие |

Преобразование сохраняет в типе ошибки источника, даже если на конкретном входе они никогда не возникнут. Тип описывает возможные исполнения. Заведомо пустой план иногда позволяет пропустить чтение, а проверка уникальности при соединении всё ещё может выполниться. Не полагайтесь на фильтр для защиты от некорректного источника.

## Где обрабатывать сбой

Обрабатывайте теги там, где известно, как поступить. Сервис загрузки знает, можно ли отложить запись для разбора. Интерфейс знает, стоит ли продолжать показывать последний успешный отчёт. В библиотечном коде часто полезно сохранить исходную ошибку.

Метод `Effect.catchTag` не перехватит синхронное исключение до создания Effect. Функции построения выражений выполняются при составлении плана. Некорректный идентификатор модели может вызвать исключение уже при объявлении. При выполнении сохраняйте структурированные поля, например `Frame.DataViolation.rule` и `StatsError.reason`. Выбрать следующую проверку поможет [разбор ошибок](/foldy/ru/docs/troubleshooting.md).

Пример границы сервисов есть в [руководстве по слоям](/foldy/ru/docs/layers.md). Дальше разберёмся, [когда сохранять строки](/foldy/ru/docs/streams-and-snapshots.md).

## API в коде

[`Frame.fromEffect`](/foldy/ru/docs/reference/frame/Frame.fromEffect.md) · [`Frame.collect`](/foldy/ru/docs/reference/frame/Frame.collect.md) · [`Frame.local`](/foldy/ru/docs/reference/frame/Frame.local.md)
