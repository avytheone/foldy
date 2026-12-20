# Time.Instant

`@foldy/frame` · type

A branded number of whole milliseconds from 1970-01-01T00:00:00Z. Earlier instants are negative.

```ts
import type { Time } from "@foldy/frame"
```

`Time.Instant`

## TypeScript

```ts
type Instant = Brand.Branded<number, "@foldy/frame/Instant">;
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

## See also

- [Expressions](/foldy/docs/expressions.md)

- [What was the price at the till?](/foldy/docs/examples/quality/prices-at-sale.md)

[`Time.parseInstant`](/foldy/docs/reference/frame/Time.parseInstant.md) · [`Time.localDate`](/foldy/docs/reference/frame/Time.localDate.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/time.ts#L8)
