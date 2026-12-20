# Time.LocalDateOptions

`@foldy/frame` · type

Задаёт часовой пояс, по которому определяется дата. Системная зона не подставляется.

```ts
import type { Time } from "@foldy/frame"
```

`Time.LocalDateOptions`

## TypeScript

```ts
interface LocalDateOptions {
    readonly timeZone: string;
}
```

- [`Time.LocalDateOptions.timeZone`](/foldy/ru/docs/reference/frame/Time.LocalDateOptions/#member-timeZone) — Обязательное имя зоны, например `UTC` или `Europe/Moscow`. При неизвестном имени план недопустим.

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

## См. также

- [Выражения](/foldy/ru/docs/expressions.md)

[`Time.localDate`](/foldy/ru/docs/reference/frame/Time.localDate.md) · [`Frame.InvalidPlan`](/foldy/ru/docs/reference/frame/Frame.InvalidPlan.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/time.ts#L18)
