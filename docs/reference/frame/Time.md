# Time

`@foldy/frame` · namespace

Separate a civil date from an instant. Converting an instant to a day requires a named time zone.

```ts
import { Time } from "@foldy/frame"
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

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

Expected output

```json
[{"instant":1772398800000,"day":"2026-03-02"}]
```

## TypeScript

[`Time.parseDate`](/foldy/docs/reference/frame/Time.parseDate.md) · [`Time.parseInstant`](/foldy/docs/reference/frame/Time.parseInstant.md) · [`Time.localDate`](/foldy/docs/reference/frame/Time.localDate.md) · [`Time.CalendarDate`](/foldy/docs/reference/frame/Time.CalendarDate.md) · [`Time.Instant`](/foldy/docs/reference/frame/Time.Instant.md) · [`Time.ParseOptions`](/foldy/docs/reference/frame/Time.ParseOptions.md) · [`Time.LocalDateOptions`](/foldy/docs/reference/frame/Time.LocalDateOptions.md)

## See also

- [Expressions](/foldy/docs/expressions.md)

[`Time.parseDate`](/foldy/docs/reference/frame/Time.parseDate.md) · [`Time.parseInstant`](/foldy/docs/reference/frame/Time.parseInstant.md) · [`Time.localDate`](/foldy/docs/reference/frame/Time.localDate.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/time.ts#L1)
