# Num.abs

`@foldy/frame` · function

Return a number’s magnitude. A required number stays a number. The operation accepts no bigint.

```ts
import { Num } from "@foldy/frame"
```

```text
Num.abs($.delta)
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame, Num } from "@foldy/frame"

const rows = Frame.fromRows([{ delta: -2 }, { delta: 0 }, { delta: null }])
const plan = rows.pipe(Frame.select($ => ({ size: Num.abs($.delta) })))
console.log(JSON.stringify(await Effect.runPromise(Frame.collect(plan).pipe(Effect.provide(Frame.local)))))
```

Expected output

```json
[{"size":2},{"size":0},{"size":null}]
```

## Behavior

The expression keeps its row or group phase. A missing property, `undefined` or `null` produces `null`. A present input gives a present result.

Local exact arithmetic keeps the numerator and denominator exact. Polars widens supported numbers to Float64 before taking the magnitude and rejects physical Int64 and UInt64.

## TypeScript

```ts
<A extends number | null | undefined, P extends ExprPhase>(value: Expr<A, P>): Expr<Mapped<A, number>, P>
```

### Supporting types

```ts
type Mapped<A, B> = A extends Missing ? null : B;
```

```ts
type Missing = null | undefined;
```

## See also

- [Expressions](/foldy/docs/expressions.md)

- [Should the catalog be loaded?](/foldy/docs/examples/quality/catalog.md)
- [Which day received the adjustment?](/foldy/docs/examples/frame/preparation.md)

[`Frame.withArithmetic`](/foldy/docs/reference/frame/Frame.withArithmetic.md) · [`expr.toFloat64`](/foldy/docs/reference/frame/expr.toFloat64.md) · [`Frame.ExprPhase`](/foldy/docs/reference/frame/Frame.ExprPhase.md) · [`Frame.Expr`](/foldy/docs/reference/frame/Frame.Expr.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/num.ts#L4)
