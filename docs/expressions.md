# Expressions

Inside `Frame.where($ => $.delay.gt(5))`, what is `$`? If you picture an arrival with a delay of seven minutes, you might try `$.delay > 5`. The builder actually receives **expressions for columns**. Call `.gt(5)` to describe the comparison that should run later.

## A value or a decision?

Use the same comparison from [the bus report](/foldy/docs/thinking-in-frames.md) twice. First store its answer on each row. Then keep only rows where the answer is true.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const arrivals = Frame.fromRows([{ delay: 7 }, { delay: 5 }, { delay: null }])
const marked = arrivals.pipe(Frame.derive($ => ({
  late: $.delay.gt(5),
  extra: $.delay.sub(5),
})))
const late = marked.pipe(Frame.where($ => $.late))
const read = Effect.all({
  all: Frame.collect(marked),
  late: Frame.collect(late),
})
console.log(JSON.stringify(await Effect.runPromise(read.pipe(Effect.provide(Frame.local)))))
```

```json
{
  "all": [
    { "delay": 7, "late": true, "extra": 2 },
    { "delay": 5, "late": false, "extra": 0 },
    { "delay": null, "late": null, "extra": null }
  ],
  "late": [{ "delay": 7, "late": true, "extra": 2 }]
}
```

The type of `$.delay` is `Frame.Expr<number | null>`. Applying `.gt(5)` gives `Frame.Expr<boolean | null>`. In a projected row `late` is an ordinary `boolean | null`. The filter discards false and unknown results. Its output type still allows nulls. Use `Frame.requireValues("delay")` to narrow the field as well as remove missing observations.

Using `.eq(null)` would produce another unknown comparison. Test for absence with `.isNull()`. Use `.fillNull(0)` only when a missing observation really represents zero. An unobserved bus could be early or late.

## When does the builder run?

Foldy calls the builder when you apply the transformation to a frame. `$` is local to that step. All sibling expressions in `Frame.derive` see the same input. To refer to `extra` in another expression, add a second step. In `Frame.select`, the returned keys describe the **entire** row. To include a constant column, return `Frame.literal(5)`.

Capture plain numbers such as the threshold, or reuse a function that takes the current fields. Saving `$.delay` and feeding it to a different plan can fail with `InvalidPlan`. A call to `Date.now()` in the builder captures a single construction time. For a changing value per row, read a timestamp column.

## Guard arithmetic explicitly

A batch of size zero has no completion rate. `Frame.ratio` expresses this policy. For a logarithm you must choose the fallback yourself.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const batches = Frame.fromRows([{ done: 8, total: 10 }, { done: 0, total: 0 }])
const rates = batches.pipe(Frame.select($ => ({
  fraction: Frame.ratio($.done, $.total),
  logSize: Frame.ifElse($.total.gt(0), $.total.log(), null),
})))
const rows = await Effect.runPromise(Frame.collect(rates).pipe(Effect.provide(Frame.local)))
console.log(JSON.stringify(rows.map(r => [r.fraction, r.logSize?.toFixed(2) ?? null])))
```

```json
[[0.8,"2.30"],[null,null]]
```

The local executor evaluates just the chosen branch of `Frame.ifElse`. A false or unknown condition selects the fallback. Boolean `.and` and `.or` can evaluate both operands. Using `$.total.gt(0).and($.total.log().gt(1))` as a guard can still fail with `DataViolation` and rule `numeric-domain`. [Polars](/foldy/docs/polars.md) checks which expressions it can execute separately.

## Which local day contains the reading?

An instrument sends timestamps in UTC. The report groups readings by the day in Moscow. Keep the original text until you can distinguish an impossible date from an absent reading.

**Local dates**. A sensor reports at 20:59 and 21:00 UTC on March 1, 2026. How many days have readings?

- UTC → One day. Both readings belong to March 1 in UTC.
- Europe/Moscow → Two days. The local clock moved from 23:59 on March 1 to 00:00 on March 2.

```ts
import { Effect } from "effect"
import { Frame, Num, Text, Time } from "@foldy/frame"

const readings = Frame.fromRows([
  { code: " a ", change: -1, at: "2026-03-01T21:00:00Z" },
  { code: " ", change: null, at: "2026-02-30T12:00:00Z" },
  { code: null, change: 0, at: null },
])
const plan = readings.pipe(
  Frame.derive($ => ({ instant: Time.parseInstant($.at, { onInvalid: "null" }) })),
  Frame.select($ => ({
    code: Text.upper(Text.trim($.code)),
    size: Num.abs($.change),
    day: Time.localDate($.instant, { timeZone: "Europe/Moscow" }),
    invalid: $.at.isNotNull().and($.instant.isNull()),
  })),
)
console.log(JSON.stringify(await Effect.runPromise(Frame.collect(plan).pipe(Effect.provide(Frame.local)))))
```

```json
[
  { "code": "A", "size": 1, "day": "2026-03-02", "invalid": false },
  { "code": "", "size": null, "day": null, "invalid": true },
  { "code": null, "size": 0, "day": null, "invalid": false }
]
```

At 21:00 UTC on March 1 the Moscow clock reaches midnight on March 2. Compare the [adjustments one minute apart](/foldy/docs/examples/frame/preparation.md). A timestamp without an offset cannot answer this question.

- `Time.parseDate` reads a Gregorian `YYYY-MM-DD` (years 0001–9999) into a branded string, `Time.CalendarDate`. A calendar date has no time zone.
- `Time.parseInstant` needs the same date, `T`, `HH:mm:ss`, optionally a dot and one to three decimal digits, and `Z` or `±HH:mm`. Hours are 00–23 and minutes and seconds 00–59. `Time.Instant` is a branded number of whole Unix milliseconds. Excess digits fail instead of rounding.
- By default a malformed present value, including `""`, fails locally with `DataViolation` and rule `invalid-date` or `invalid-instant`. The explicit soft mode above returns null. A missing input always yields null. February 30 stays invalid.
- `Time.localDate` requires a named zone. An unrecognized name yields `InvalidPlan` before reading. An offset that moves the local year outside 0001–9999 gives `local-date-range`. The host's default zone plays no role.

`Text.trim` removes ECMAScript whitespace at both ends. `Text.upper` and `Text.lower` use locale-independent Unicode case conversion. A blank becomes `""`. Use a second derivation with `Frame.ifElse($.code.eq(""), null, $.code)` if your application treats it as missing. `Num.abs` preserves exact rational intermediates in [exact mode](/foldy/docs/arithmetic.md). All these expressions keep their input phase. The [Polars guide](/foldy/docs/polars.md) lists the supported subset and the additional zone check.

## Check the phase

An ordinary column has phase `"row"`. `Frame.mean($.delay)` reduces several observations to one `Frame.Expr<number | null, "group">`. Combine it with another aggregate in `Frame.summarize`. To keep each input row and attach information from its neighbors, use a [window](/foldy/docs/window.md). The phase prevents an accidental mixture of the two units of observation.

## API in this code

[`Frame.fromRows`](/foldy/docs/reference/frame/Frame.fromRows.md) · [`Frame.derive`](/foldy/docs/reference/frame/Frame.derive.md) · [`expr.gt`](/foldy/docs/reference/frame/expr.gt.md) · [`expr.sub`](/foldy/docs/reference/frame/expr.sub.md) · [`Frame.where`](/foldy/docs/reference/frame/Frame.where.md) · [`Frame.collect`](/foldy/docs/reference/frame/Frame.collect.md) · [`Frame.local`](/foldy/docs/reference/frame/Frame.local.md) · [`Frame.select`](/foldy/docs/reference/frame/Frame.select.md) · [`Frame.ratio`](/foldy/docs/reference/frame/Frame.ratio.md) · [`Frame.ifElse`](/foldy/docs/reference/frame/Frame.ifElse.md) · [`expr.log`](/foldy/docs/reference/frame/expr.log.md) · [`Time.parseInstant`](/foldy/docs/reference/frame/Time.parseInstant.md) · [`Text.upper`](/foldy/docs/reference/frame/Text.upper.md) · [`Text.trim`](/foldy/docs/reference/frame/Text.trim.md) · [`Num.abs`](/foldy/docs/reference/frame/Num.abs.md) · [`Time.localDate`](/foldy/docs/reference/frame/Time.localDate.md) · [`expr.isNotNull`](/foldy/docs/reference/frame/expr.isNotNull.md) · [`expr.and`](/foldy/docs/reference/frame/expr.and.md) · [`expr.isNull`](/foldy/docs/reference/frame/expr.isNull.md)
