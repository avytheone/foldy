# Time.parseInstant

`@foldy/frame` · function

Parse an ISO timestamp into Unix milliseconds. Invalid text gives `invalid-instant` in strict mode.

```ts
import { Time } from "@foldy/frame"
```

```text
Time.parseInstant($.at)
Time.parseInstant($.at, { onInvalid: "null" })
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

Supply `YYYY-MM-DDTHH:mm:ss` with year 0001–9999, optionally a dot and 1–3 digits, then `Z` or `±HH:mm`. Hours run from 00 to 23, minutes and seconds from 00 to 59. Extra precision is rejected.

A missing input produces null. Malformed text, including an empty string, fails during local evaluation by default. With `{ onInvalid: "null" }` the type includes null even for required text. Keep the original field to distinguish the two cases. Polars supports only this explicit soft mode.

## TypeScript

```ts
<A extends Input, P extends ExprPhase, M extends Mode = "fail">(value: Expr<A, P>, options?: ParseOptions<M>): Expr<Parsed<A, M, Instant>, P>
```

### Supporting types

```ts
type Input = string | null | undefined;
```

```ts
type Mode = "fail" | "null";
```

```ts
type Parsed<A, M, B> = Mapped<A, B> | (M extends "null" ? null : never);
```

```ts
type Mapped<A, B> = A extends Missing ? null : B;
```

```ts
type Missing = null | undefined;
```

## See also

- [Expressions](/foldy/docs/expressions.md)

- [Should the catalog be loaded?](/foldy/docs/examples/quality/catalog.md)
- [What was the price at the till?](/foldy/docs/examples/quality/prices-at-sale.md)
- [Which day received the adjustment?](/foldy/docs/examples/frame/preparation.md)

[`Time.Instant`](/foldy/docs/reference/frame/Time.Instant.md) · [`Time.ParseOptions`](/foldy/docs/reference/frame/Time.ParseOptions.md) · [`Time.localDate`](/foldy/docs/reference/frame/Time.localDate.md) · [`Frame.DataViolation`](/foldy/docs/reference/frame/Frame.DataViolation.md) · [`Frame.ExprPhase`](/foldy/docs/reference/frame/Frame.ExprPhase.md) · [`Frame.Expr`](/foldy/docs/reference/frame/Frame.Expr.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/time.ts#L31)
