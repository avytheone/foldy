# Split a royalty seven ways

Binary arithmetic leaves a tiny residual after multiplying by seven. The rational query returns no mismatches.

[Setup](/foldy/docs/start.md). Run from the repository root.

```sh
bun packages/frame/examples/royalties.ts
```

[frame/examples/royalties.ts](https://github.com/avytheone/foldy/blob/main/packages/frame/examples/royalties.ts)

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

// A contract pays one seventh of the sale price. Is any fraction left after seven shares?
const invoices = Frame.fromRows([{ title: "Relay", cents: 1004 }])
const residual = (input: typeof invoices) => input.pipe(
  Frame.derive($ => ({ share: $.cents.div(7) })),
  Frame.derive($ => ({ remainder: $.cents.sub($.share.mul(7)) })),
  Frame.where($ => $.remainder.eq(0).eq(false)),
  Frame.collect,
)

const exact = invoices.pipe(Frame.withArithmetic({ mode: "exact-rational", inputs: "binary64-exact" }))
const audit = Effect.all({ binary: residual(invoices), rational: residual(exact) })
console.log(JSON.stringify(await Effect.runPromise(audit.pipe(Effect.provide(Frame.local))), null, 2))
```

Small rounding errors can add up across rows. Decide the smallest unit you must preserve, keep the exact values for as long as possible and check whether your rules round each item or the final total.

[Arithmetic and precision](/foldy/docs/arithmetic.md)

## API in this code

[`Frame.fromRows`](/foldy/docs/reference/frame/Frame.fromRows.md) · [`Frame.derive`](/foldy/docs/reference/frame/Frame.derive.md) · [`expr.div`](/foldy/docs/reference/frame/expr.div.md) · [`expr.sub`](/foldy/docs/reference/frame/expr.sub.md) · [`expr.mul`](/foldy/docs/reference/frame/expr.mul.md) · [`Frame.where`](/foldy/docs/reference/frame/Frame.where.md) · [`expr.eq`](/foldy/docs/reference/frame/expr.eq.md) · [`Frame.collect`](/foldy/docs/reference/frame/Frame.collect.md) · [`Frame.withArithmetic`](/foldy/docs/reference/frame/Frame.withArithmetic.md) · [`Frame.local`](/foldy/docs/reference/frame/Frame.local.md)
