# Time

`@foldy/frame` · namespace

Различает календарную дату и момент времени. Чтобы определить день по моменту, укажите часовой пояс.

```ts
import { Time } from "@foldy/frame"
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame, Time } from "@foldy/frame"

const rows = Frame.fromRows([{ at: "2026-03-01T21:00:00Z" }])
const zone: Time.LocalDateOptions = { timeZone: "Europe/Moscow" }
const plan = rows.pipe(Frame.select($ => {
  const instant: Frame.Expr<Time.Instant> = Time.parseInstant($.at)
  return { instant, day: Time.localDate(instant, zone) }
}))
console.log(JSON.stringify(await Effect.runPromise(Frame.collect(plan).pipe(Effect.provide(Frame.local)))))
```

Результат

```json
[{"instant":1772398800000,"day":"2026-03-02"}]
```

## TypeScript

[`Time.parseDate`](/foldy/ru/docs/reference/frame/Time.parseDate.md) · [`Time.parseInstant`](/foldy/ru/docs/reference/frame/Time.parseInstant.md) · [`Time.localDate`](/foldy/ru/docs/reference/frame/Time.localDate.md) · [`Time.CalendarDate`](/foldy/ru/docs/reference/frame/Time.CalendarDate.md) · [`Time.Instant`](/foldy/ru/docs/reference/frame/Time.Instant.md) · [`Time.ParseOptions`](/foldy/ru/docs/reference/frame/Time.ParseOptions.md) · [`Time.LocalDateOptions`](/foldy/ru/docs/reference/frame/Time.LocalDateOptions.md)

## См. также

- [Выражения](/foldy/ru/docs/expressions.md)

[`Time.parseDate`](/foldy/ru/docs/reference/frame/Time.parseDate.md) · [`Time.parseInstant`](/foldy/ru/docs/reference/frame/Time.parseInstant.md) · [`Time.localDate`](/foldy/ru/docs/reference/frame/Time.localDate.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/time.ts#L1)
