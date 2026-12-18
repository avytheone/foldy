# Повторно использовать типизированное преобразование

Применим одно правило к тестовым строкам и внешнему пакету данных. Сохраним ошибку декодирования в ветке внешнего источника. После [подготовки](start.md) сохраните программу как `alerts.ts` и запустите `bun alerts.ts`.

## Задайте преобразованию собственный выход

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"

const Input = Schema.Struct({ delay: Schema.fromJsonString(Schema.Finite) })
type Reading = typeof Input.Type
type Alert = { minutesOver: number }

const alerts = (threshold: number): Frame.Transform<Reading, Alert> =>
  input => input.pipe(
    Frame.where($ => $.delay.gt(threshold)),
    Frame.select($ => ({ minutesOver: $.delay.sub(threshold) })),
  )

const local = Frame.fromRows([{ delay: 7 }, { delay: 4 }])
const remote = Frame.fromEffect(
  Effect.succeed([{ delay: "8" }]),
  { schema: Input },
)
const run = Effect.all({
  local: local.pipe(alerts(5), Frame.collect),
  remote: remote.pipe(alerts(5), Frame.collect),
})
console.log(JSON.stringify(await Effect.runPromise(run.pipe(Effect.provide(Frame.local)))))
```

```json
{"local":[{"minutesOver":2}],"remote":[{"minutesOver":3}]}
```

Тип `Frame.Transform<Reading, Alert>` описывает функцию с параметрами типов для ошибок и окружения входного фрейма. В локальной ветке ошибки схемы нет. Во внешней ветке текст декодируется до применения того же порога. Замените `"8"` на `"late"`, чтобы увидеть ошибку.

## Сохраните исходные столбцы

Шаг `Frame.select` задаёт точный состав результата. Если нужны дополнительные поля, например маршрут или время, объявите минимальный вход именованного фильтра. Foldy проверит выражение на этом конкретном типе и сохранит полную строку вызывающего кода в результате.

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"

class Late extends Frame.Filter("Late", {
  requires: { delay: Schema.Number },
  where: $ => $.delay.gt(5),
}) {}
const calls = Frame.fromRows([{ route: "T7", delay: 7 }])
const report = calls.pipe(Frame.where(Late), Frame.collect, Effect.provide(Frame.local))
const rows = await Effect.runPromise(report)
console.log(JSON.stringify(rows.map(r => r.route)))
```

```json
["T7"]
```

## Повторно используйте часть запроса

Для одного измерения подходит `Frame.field`, для именованного фильтра с объявленными столбцами — `Frame.Filter`, для нескольких шагов — функция преобразования. Стройте выражения из полей текущего вызова. Ссылка на выражение предыдущего плана может не пройти проверку.

Подробнее о [выводе типов](type-inference.md) и [составлении выборки полей](optics.md).
