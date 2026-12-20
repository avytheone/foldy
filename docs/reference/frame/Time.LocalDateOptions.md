# Time.LocalDateOptions

`@foldy/frame` · type

Select the named time zone whose calendar defines a day. There is no system default.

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

- [`Time.LocalDateOptions.timeZone`](/foldy/docs/reference/frame/Time.LocalDateOptions/#member-timeZone) — Required named zone such as `UTC` or `Europe/Moscow`. An unknown name makes the plan invalid.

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

## See also

- [Expressions](/foldy/docs/expressions.md)

[`Time.localDate`](/foldy/docs/reference/frame/Time.localDate.md) · [`Frame.InvalidPlan`](/foldy/docs/reference/frame/Frame.InvalidPlan.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/time.ts#L18)
