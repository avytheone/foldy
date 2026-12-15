# Arithmetic and precision

A record earned 1,004 cents. Split the amount into seven equal shares and multiply back. Why would an audit flag a difference?

## Reproduce the rounding error

```sh
bun packages/frame/examples/royalties.ts
```

[royalties.ts](../examples/royalties.ts) compares the original amount with seven shares before formatting it for display. In JavaScript, `1004 / 7 * 7` is `1003.9999999999999`. In a strict equality check, the small difference counts.

## Compare before rounding

```ts
import { Effect } from "effect"
import { Columns, Frame, Rows } from "@foldy/frame"

const invoices = Frame.fromRows([{ cents: 1004 }])
const audit = invoices.pipe(
  Frame.withArithmetic({ mode: "exact-rational", inputs: "binary64-exact" }),
  Columns.derive($ => ({ share: $.cents.div(7) })),
  Rows.where($ => $.share.mul(7).eq($.cents).eq(false)),
)
console.log(await Effect.runPromise(Frame.collect(audit).pipe(Effect.provide(Frame.local))))
```

The result is `[]`. `Frame.local` carries exact fractions through the query, including both sides of a join and aggregations. The original `invoices` frame remains reusable with its previous settings. Polars rejects exact arithmetic.

Each finite input is interpreted as the **actual binary64 value**. A decimal literal like `0.1` has already been rounded by JavaScript. Use integer minor units when the input is a count of cents. Deciding where to allocate indivisible cents still needs a business rule.

## Choose a conversion point

- Use `add`, `sub`, `mul` and `div` on numeric expressions. `Expr.literal(6).sub($.copies)` puts a constant on the left. `Expr.ratio(numerator, denominator)` produces `null` for a zero denominator.
- `toFloat64()` deliberately rounds inside the query. A [snapshot](execution.md) retains exact cells. `collect`, `preview`, `stream` and `Series.quantile` expose ordinary JavaScript numbers.
- `asString()` turns a non-null value into text. Use it when both branches of `Expr.ifElse` need to produce strings. [Polars](../../polars/docs/README.md) checks branch types to prevent silent coercion.

## Transform measurements

`$.sales.sqrt()` accepts nonnegative numbers. `$.minutes.log()` is the natural logarithm and requires positive numbers. `$.score.exp()` raises e to the power of the score. All three preserve null and require finite inputs and outputs. A domain or range violation gives `DataViolation`. To skip a nonpositive duration explicitly, use `Expr.ifElse($.minutes.gt(0), $.minutes.log(), null)`.

An optional column such as `minutes?: number` can participate directly in arithmetic. A missing field, `undefined` or `null` gives `null` in `$.minutes.sqrt()` and `$.minutes.add(1)`. Use `$.minutes.fillNull(0)` only if a missing duration really means zero. Reading the field directly or calling `toFloat64()` preserves `undefined`.

In exact mode, variance and covariance stay rational. Square roots, standard deviations and correlations cross a Float64 boundary. Logarithms and exponentials evaluate after conversion to Float64. [Regression](../../stats/docs/regression.md) also evaluates its feature expressions on exposed Float64 values.
