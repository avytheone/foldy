# Time.CalendarDate

`@foldy/frame` · type

Маркированная строка `YYYY-MM-DD` григорианского календаря. В ней нет времени суток и смещения.

```ts
import type { Time } from "@foldy/frame"
```

`Time.CalendarDate`

## TypeScript

```ts
type CalendarDate = Brand.Branded<string, "@foldy/frame/CalendarDate">;
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame, Time } from "@foldy/frame"

const rows = Frame.fromRows([{ day: "2024-02-29" }, { day: "2026-02-29" }])
const options = { onInvalid: "null" } satisfies Time.ParseOptions
const plan = rows.pipe(Frame.select($ => ({ day: Time.parseDate($.day, options) })))
const result: readonly { day: Time.CalendarDate | null }[] =
  await Effect.runPromise(Frame.collect(plan).pipe(Effect.provide(Frame.local)))
console.log(JSON.stringify(result))
```

Результат

```json
[{"day":"2024-02-29"},{"day":null}]
```

## См. также

- [Выражения](/foldy/ru/docs/expressions.md)

[`Time.parseDate`](/foldy/ru/docs/reference/frame/Time.parseDate.md) · [`Time.localDate`](/foldy/ru/docs/reference/frame/Time.localDate.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/time.ts#L6)
