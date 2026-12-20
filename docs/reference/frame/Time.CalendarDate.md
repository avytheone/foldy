# Time.CalendarDate

`@foldy/frame` · type

A branded `YYYY-MM-DD` string in the Gregorian calendar. It carries no time of day or offset.

```ts
import type { Time } from "@foldy/frame"
```

`Time.CalendarDate`

## TypeScript

```ts
type CalendarDate = Brand.Branded<string, "@foldy/frame/CalendarDate">;
```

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

## See also

- [Expressions](/foldy/docs/expressions.md)

[`Time.parseDate`](/foldy/docs/reference/frame/Time.parseDate.md) · [`Time.localDate`](/foldy/docs/reference/frame/Time.localDate.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/time.ts#L6)
