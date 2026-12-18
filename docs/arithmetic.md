# Arithmetic and precision

Small rounding errors can add up across rows. Decide the smallest unit you must preserve, keep the exact values for as long as possible and check whether your rules round each item or the final total.

**When to round**. Three tasks each consume 1.4 seconds. The report shows only whole seconds.

- Round each job → 3 seconds. Each row loses 0.4 seconds before you add it.
- Round the total → 4 seconds. The total is 4.2 seconds. Decide which rule your report promises.

A record earned 1,004 cents. Split the amount into seven equal shares and multiply back. Why would an audit flag a difference?

## Reproduce the rounding error

```sh
bun packages/frame/examples/royalties.ts
```

[royalties.ts](/foldy/docs/examples/frame/royalties.md) compares the original amount with seven shares before formatting it for display. In JavaScript, `1004 / 7 * 7` is `1003.9999999999999`. In a strict equality check, the small difference counts.

## Compare before rounding

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const invoices = Frame.fromRows([{ cents: 1004 }])
const audit = invoices.pipe(
  Frame.withArithmetic({ mode: "exact-rational", inputs: "binary64-exact" }),
  Frame.derive($ => ({ share: $.cents.div(7) })),
  Frame.where($ => $.share.mul(7).eq($.cents).eq(false)),
)
console.log(await Effect.runPromise(Frame.collect(audit).pipe(Effect.provide(Frame.local))))
```

The result is `[]`. `Frame.local` carries exact fractions through the query, including both sides of a join and aggregations. The original `invoices` frame remains reusable with its previous settings. Polars rejects exact arithmetic.

Each finite input is interpreted as the **actual binary64 value**. A decimal literal like `0.1` has already been rounded by JavaScript. Use integer minor units when the input is a count of cents. Deciding where to allocate indivisible cents still needs a business rule.

## Choose a conversion point

- Use `add`, `sub`, `mul` and `div` on numeric expressions. `Frame.literal(6).sub($.copies)` puts a constant on the left. `Frame.ratio(numerator, denominator)` produces `null` for a zero denominator.
- `toFloat64()` deliberately rounds inside the query. A [snapshot](/foldy/docs/execution.md) retains exact cells. `collect`, `preview`, `stream` and `Frame.quantile` expose ordinary JavaScript numbers.
- `asString()` turns a non-null value into text. Use it when both branches of `Frame.ifElse` need to produce strings. [Polars](/foldy/docs/polars.md) checks branch types to prevent silent coercion.

## Transform measurements

`$.sales.sqrt()` accepts nonnegative numbers. `$.minutes.log()` is the natural logarithm and requires positive numbers. `$.score.exp()` raises e to the power of the score. All three preserve null and require finite inputs and outputs. A domain or range violation gives `DataViolation`. To skip a nonpositive duration explicitly, use `Frame.ifElse($.minutes.gt(0), $.minutes.log(), null)`.

An optional column such as `minutes?: number` can participate directly in arithmetic. A missing field, `undefined` or `null` gives `null` in `$.minutes.sqrt()` and `$.minutes.add(1)`. Use `$.minutes.fillNull(0)` only if a missing duration really means zero. Reading the field directly or calling `toFloat64()` preserves `undefined`.

In exact mode, variance and covariance stay rational. Square roots, standard deviations and correlations cross a Float64 boundary. Logarithms and exponentials evaluate after conversion to Float64. [Regression](/foldy/docs/regression.md) also evaluates its feature expressions on exposed Float64 values.

[Why a record shop? Introduction to the Side B course](/foldy/docs/side-b.md)

## Your decision

There is one copy of Relay and there are two of Orbit. A copy costs $12 and $14 respectively. The target is six of each. The supplier sends two prices for Orbit. Can you approve a $116 invoice?

Five times 12 plus four times 14 gives $116 with a single valid quote for each release. Ask which Orbit quote applies. A many-to-one join detects the duplicate. Choosing the first row could silently pick an old price.

## API in this code

[`Frame.fromRows`](/foldy/docs/reference/frame/Frame.fromRows.md) · [`Frame.withArithmetic`](/foldy/docs/reference/frame/Frame.withArithmetic.md) · [`Frame.derive`](/foldy/docs/reference/frame/Frame.derive.md) · [`expr.div`](/foldy/docs/reference/frame/expr.div.md) · [`Frame.where`](/foldy/docs/reference/frame/Frame.where.md) · [`expr.mul`](/foldy/docs/reference/frame/expr.mul.md) · [`expr.eq`](/foldy/docs/reference/frame/expr.eq.md) · [`Frame.collect`](/foldy/docs/reference/frame/Frame.collect.md) · [`Frame.local`](/foldy/docs/reference/frame/Frame.local.md)
