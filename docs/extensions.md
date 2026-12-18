# Extending a query

A bus operator pays a penalty for each minute past a grace period. You want one definition of this rule in reports, exports and tests. The smallest useful extension is a TypeScript function that accepts an expression.

## Give the executor something it can evaluate

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const overdue = (minutes: Frame.Expr<number>, grace: number) =>
  Frame.ifElse(minutes.gt(grace), minutes.sub(grace), 0)

const calls = Frame.fromRows([{ planned: 5, actual: 8 }, { planned: 6, actual: 5 }])
const report = calls.pipe(Frame.select($ => ({
  chargeable: overdue($.actual.sub($.planned), 1),
})))
const read = Frame.collect(report).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

```json
[{"chargeable":2},{"chargeable":0}]
```

On the first row the difference is three minutes. The grace period absorbs one. On the second row the bus is early. The same expression, assembled when the plan is built, runs on both rows. The executor sees subtraction, comparison and a branch. It never needs a definition for `overdue`.

The argument `Frame.Expr<number>` accepts a row expression with a known numeric value. If readings can be missing, decide whether to discard the row, supply a value or propagate a missing result. The type makes that choice visible at the call site. A host-language `if` on an expression would branch once on an object during plan construction.

## Where does custom code run?

| Extension | Boundary | Consequence |
| --- | --- | --- |
| Function returning expressions | Plan construction | Supported wherever the resulting operations are supported |
| `Frame.Filter` or `Frame.Transform` | One or more plan steps | [Reuse a transformation](/foldy/docs/reuse-transform.md) while preserving incoming errors and services |
| Effect or Stream with custom parsing | Before the frame | The application owns decoding, failures and resource lifetime |
| `Frame.run` with a sink | As output rows arrive | Application code handles output rows on executors with streaming support |
| `Frame.Executor` | Execution service | The backend owns translation, limits and supported operations |

An operation that needs an HTTP call per item cannot simply run inside a projection. For a small lookup, fetch the mapping once in an Effect, then [join](/foldy/docs/join-tables.md) it with the original input. For a large external system consider a source or an [executor adapter](/foldy/docs/adapters.md).

## Test the boundary you chose

Use a tiny fixture containing the threshold itself, one minute on either side and a missing reading if permitted. Run the same plan against each supported source. `Frame.check` can catch an unsupported operation before reading. Run the result too. A successful check alone cannot show whether two executors agree on the numbers.

## API in this code

[`Frame.Expr`](/foldy/docs/reference/frame/Frame.Expr.md) · [`Frame.ifElse`](/foldy/docs/reference/frame/Frame.ifElse.md) · [`expr.gt`](/foldy/docs/reference/frame/expr.gt.md) · [`expr.sub`](/foldy/docs/reference/frame/expr.sub.md) · [`Frame.fromRows`](/foldy/docs/reference/frame/Frame.fromRows.md) · [`Frame.select`](/foldy/docs/reference/frame/Frame.select.md) · [`Frame.collect`](/foldy/docs/reference/frame/Frame.collect.md) · [`Frame.local`](/foldy/docs/reference/frame/Frame.local.md)
