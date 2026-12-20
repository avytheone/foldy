# Time.ParseOptions

`@foldy/frame` · type

Choose what happens to malformed text. A null or absent cell always remains missing.

```ts
import type { Time } from "@foldy/frame"
```

`Time.ParseOptions`

## TypeScript

```ts
interface ParseOptions<M extends Mode = Mode> {
    readonly onInvalid?: M;
}
```

- [`Time.ParseOptions.onInvalid`](/foldy/docs/reference/frame/Time.ParseOptions/#member-onInvalid) — Fail with a data violation on malformed text, including an empty string. Choose `null` to keep the row with a missing result. A missing input always yields null. Default `"fail"`.

### Supporting types

```ts
type Mode = "fail" | "null";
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

[`Time.parseDate`](/foldy/docs/reference/frame/Time.parseDate.md) · [`Time.parseInstant`](/foldy/docs/reference/frame/Time.parseInstant.md) · [`Frame.DataViolation`](/foldy/docs/reference/frame/Frame.DataViolation.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/time.ts#L14)
