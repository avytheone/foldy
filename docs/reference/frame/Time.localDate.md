# Time.localDate

`@foldy/frame` · function

Find the Gregorian date of an instant in the selected zone. Missing instants give null.

```ts
import { Time } from "@foldy/frame"
```

```text
Time.localDate($.instant, { timeZone: "Europe/Moscow" })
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

## Behavior

An invalid zone fails `Frame.check` with `InvalidPlan`. A local year outside 0001–9999 gives `local-date-range`. Polars checks the range separately and supports row expressions. For summaries add a subsequent projection. Zone database versions can differ.

## TypeScript

```ts
<A extends Instant | null | undefined, P extends ExprPhase>(value: Expr<A, P>, options: LocalDateOptions): Expr<Mapped<A, CalendarDate>, P>
```

### Supporting types

```ts
type Mapped<A, B> = A extends Missing ? null : B;
```

```ts
type Missing = null | undefined;
```

## Troubleshooting

- [`local-date-range`](/foldy/docs/troubleshooting/#local-date-range) — Applying the zone put the year outside 0001–9999. Check the incoming instant and the chosen zone.

## See also

- [Expressions](/foldy/docs/expressions.md)

- [Should the catalog be loaded?](/foldy/docs/examples/quality/catalog.md)
- [Which day received the adjustment?](/foldy/docs/examples/frame/preparation.md)

[`Time.Instant`](/foldy/docs/reference/frame/Time.Instant.md) · [`Time.CalendarDate`](/foldy/docs/reference/frame/Time.CalendarDate.md) · [`Time.LocalDateOptions`](/foldy/docs/reference/frame/Time.LocalDateOptions.md) · [`Time.parseInstant`](/foldy/docs/reference/frame/Time.parseInstant.md) · [`Frame.check`](/foldy/docs/reference/frame/Frame.check.md) · [`Frame.ExprPhase`](/foldy/docs/reference/frame/Frame.ExprPhase.md) · [`Frame.Expr`](/foldy/docs/reference/frame/Frame.Expr.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/time.ts#L39)
