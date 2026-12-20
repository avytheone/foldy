# Which day received the adjustment?

Two adjustments one minute apart fall on different days in Moscow. A malformed timestamp stays visible.

[Setup](/foldy/docs/start.md). Run from the repository root.

```sh
bun packages/frame/examples/preparation.ts
```

[frame/examples/preparation.ts](https://github.com/avytheone/foldy/blob/main/packages/frame/examples/preparation.ts)

```ts
import { Effect } from "effect"
import { Frame, Num, Text, Time } from "@foldy/frame"

const adjustments = Frame.fromRows([
  { sku: " rl-7 ", delta: -2, at: "2026-03-01T20:59:00Z" },
  { sku: "RL-7", delta: 0, at: "2026-03-01T21:00:00Z" },
  { sku: "orb", delta: null, at: "2026-02-30T12:00:00Z" },
])
const plan = adjustments.pipe(
  Frame.derive($ => ({ instant: Time.parseInstant($.at, { onInvalid: "null" }) })),
  Frame.select($ => ({
    sku: Text.upper(Text.trim($.sku)),
    magnitude: Num.abs($.delta),
    day: Time.localDate($.instant, { timeZone: "Europe/Moscow" }),
    invalidAt: $.at.isNotNull().and($.instant.isNull()),
  })),
)
console.log(JSON.stringify(await Effect.runPromise(Frame.collect(plan).pipe(Effect.provide(Frame.local)))))
```

An instrument sends timestamps in UTC. The report groups readings by the day in Moscow. Keep the original text until you can distinguish an impossible date from an absent reading.

[Expressions](/foldy/docs/expressions.md)

## API in this code

[`Frame.fromRows`](/foldy/docs/reference/frame/Frame.fromRows.md) · [`Frame.derive`](/foldy/docs/reference/frame/Frame.derive.md) · [`Time.parseInstant`](/foldy/docs/reference/frame/Time.parseInstant.md) · [`Frame.select`](/foldy/docs/reference/frame/Frame.select.md) · [`Text.upper`](/foldy/docs/reference/frame/Text.upper.md) · [`Text.trim`](/foldy/docs/reference/frame/Text.trim.md) · [`Num.abs`](/foldy/docs/reference/frame/Num.abs.md) · [`Time.localDate`](/foldy/docs/reference/frame/Time.localDate.md) · [`expr.isNotNull`](/foldy/docs/reference/frame/expr.isNotNull.md) · [`expr.and`](/foldy/docs/reference/frame/expr.and.md) · [`expr.isNull`](/foldy/docs/reference/frame/expr.isNull.md) · [`Frame.collect`](/foldy/docs/reference/frame/Frame.collect.md) · [`Frame.local`](/foldy/docs/reference/frame/Frame.local.md)
