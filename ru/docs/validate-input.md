# Проверить пакет внешних данных

Примем массив событий, только если каждую длительность можно преобразовать в конечное число. Сохраним различие между пустым пакетом и отклонённым. После [подготовки](/foldy/ru/docs/start.md) запустите программу командой `bun ingest.ts` в корне проекта.

## Оставьте тип unknown до проверки

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"

const Event = Schema.Struct({
  id: Schema.String,
  duration: Schema.fromJsonString(Schema.Finite),
})

function ingest(payload: unknown) {
  const events = Frame.fromEffect(Effect.succeed(payload), { schema: Event })
  return Frame.collect(events).pipe(
    Effect.map(rows => ({ accepted: true, rows })),
    Effect.catchTag("SchemaError", () =>
      Effect.succeed({ accepted: false, reason: "invalid payload" })),
  )
}

const run = Effect.all([
  ingest([{ id: "a", duration: "12" }]),
  ingest([{ id: "b", duration: "8" }, { id: "c", duration: "" }]),
]).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(run)))
```

```json
[
  {"accepted":true,"rows":[{"id":"a","duration":12}]},
  {"accepted":false,"reason":"invalid payload"}
]
```

Источник передаёт число в формате JSON внутри строки. Первая длительность стала числом 12. Во втором пакете пустая строка нарушает этот формат. Пакет отклонён целиком, включая корректную запись. Замените второй вход на `[]`. Программа успешно вернёт ноль строк. Вызывающий код различает эти ситуации.

## Обработайте нужную ошибку

Источник `Frame.fromEffect` декодирует массив при выполнении запроса. У сбоя чтения до декодирования сохранится исходный тип ошибки. Вызов `Effect.catchTag("SchemaError", …)` обрабатывает только ошибку схемы. В приложении сохраняйте причину и идентификатор источника для диагностики. В ответе примера намеренно нет содержимого исходной записи.

Даже для просмотра одной строки этот источник декодирует массив. Для независимой проверки записей по мере поступления передайте поток Effect в `Frame.fromStream` вместе со схемой. Если нужно отложить некорректные записи и продолжить обработку остальных, превратите каждое значение в результат успешной или неудачной проверки **до** построения фрейма принятых записей. Поток с ошибкой остановится на первом сбое.

Каждая запись в отдельности может пройти проверку по схеме, а в выгрузке встретятся одинаковые идентификаторы. После декодирования проверьте весь набор с помощью [профиля качества](/foldy/ru/docs/quality.md).

Подробнее о [типах декодированных строк](/foldy/ru/docs/rows-and-schemas.md) и [разборе файла CSV с адресами записей](/foldy/ru/docs/csv.md).

## API в коде

[`Frame.fromEffect`](/foldy/ru/docs/reference/frame/Frame.fromEffect.md) · [`Frame.collect`](/foldy/ru/docs/reference/frame/Frame.collect.md) · [`Frame.local`](/foldy/ru/docs/reference/frame/Frame.local.md)
