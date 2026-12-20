# Frame.withArithmetic

`@foldy/frame` · function

Use exact rational intermediates for local arithmetic on finite binary64 inputs. The setting applies to the whole resulting plan.

```ts
import { Frame } from "@foldy/frame"
```

```text
Frame.withArithmetic(plan, options)
plan.pipe(Frame.withArithmetic(options))
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

### In a pipe

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const data = Frame.fromRows([{ x: 1 }])
const plan = data.pipe(
  Frame.withArithmetic({ mode: "exact-rational", inputs: "binary64-exact" }),
  Frame.select($ => ({ value: $.x.add(1e16).sub(1e16) })),
)

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

### Direct call

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const data = Frame.fromRows([{ x: 1 }])
const plan = Frame.withArithmetic(data, { mode: "exact-rational", inputs: "binary64-exact" }).pipe(
  Frame.select($ => ({ value: $.x.add(1e16).sub(1e16) })),
)

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

### Expected output of either program

```json
[{"value":1}]
```

## Behavior

Both options shown in the example are required. The starting value is the binary64 number JavaScript has already stored, so `0.1` does not become an exact decimal tenth. The type stays `number`. For money start from integer minor units.

Null propagation is unchanged. Division by zero still fails. Nonfinite numeric operands can cause `Frame.DataViolation`. A snapshot retains exact cells. Collection, streaming and explicit `expr.toFloat64` expose rounded numbers. Polars rejects exact mode.

## TypeScript

Overload 1

```ts
(options: ArithmeticOptions): SameRows
```

Overload 2

```ts
<A extends object, E, R>(self: Frame<A, E, R>, options: ArithmeticOptions): Frame<A, E, R>
```

### Supporting types

```ts
interface ArithmeticOptions {
    readonly mode: "exact-rational";
    readonly inputs: "binary64-exact";
}
```

```ts
type SameRows = <A extends object, E, R>(self: Frame<A, E, R>) => Frame<A, E, R>;
```

### Other import paths

- `import type { withArithmetic } from "@foldy/frame/adapter"` · `typeof withArithmetic`

## See also

- [Arithmetic and precision](/foldy/docs/arithmetic.md)

- [Split a royalty seven ways](/foldy/docs/examples/frame/royalties.md)

[`expr.toFloat64`](/foldy/docs/reference/frame/expr.toFloat64.md) · [`expr.div`](/foldy/docs/reference/frame/expr.div.md) · [`Frame.ratio`](/foldy/docs/reference/frame/Frame.ratio.md) · [`Frame.materialize`](/foldy/docs/reference/frame/Frame.materialize.md) · [`Frame`](/foldy/docs/reference/frame/Frame.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/frame.ts#L405)
