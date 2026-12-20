# Time.parseDate

`@foldy/frame` · function

Parse exactly `YYYY-MM-DD` with a year from 0001 to 9999. A nonexistent day such as 2026-02-30 gives `invalid-date` in strict mode.

```ts
import { Time } from "@foldy/frame"
```

```text
Time.parseDate($.date, { onInvalid: "null" })
```

Result `Time.CalendarDate`

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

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

Expected output

```json
[{"day":"2024-02-29"},{"day":null}]
```

## Behavior

A missing input produces null. Malformed text, including an empty string, fails during local evaluation by default. With `{ onInvalid: "null" }` the type includes null even for required text. Keep the original field to distinguish the two cases. Polars supports only this explicit soft mode.

## TypeScript

```ts
<A extends Input, P extends ExprPhase, M extends Mode = "fail">(value: Expr<A, P>, options?: ParseOptions<M>): Expr<Parsed<A, M, CalendarDate>, P>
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

[`Time.CalendarDate`](/foldy/docs/reference/frame/Time.CalendarDate.md) · [`Time.ParseOptions`](/foldy/docs/reference/frame/Time.ParseOptions.md) · [`Time.parseInstant`](/foldy/docs/reference/frame/Time.parseInstant.md) · [`Frame.DataViolation`](/foldy/docs/reference/frame/Frame.DataViolation.md) · [`Frame.ExprPhase`](/foldy/docs/reference/frame/Frame.ExprPhase.md) · [`Frame.Expr`](/foldy/docs/reference/frame/Frame.Expr.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/time.ts#L23)
