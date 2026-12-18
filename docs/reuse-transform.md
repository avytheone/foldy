# Reuse a typed transformation

Run one rule against fixture rows and an external payload. Keep the decoding failure on the external path. Save as `alerts.ts` after [setup](/foldy/docs/start.md), then run `bun alerts.ts`.

## Give the transformation its own output

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"

const Input = Schema.Struct({ delay: Schema.fromJsonString(Schema.Finite) })
type Reading = typeof Input.Type
type Alert = { minutesOver: number }

const alerts = (threshold: number): Frame.Transform<Reading, Alert> =>
  input => input.pipe(
    Frame.where($ => $.delay.gt(threshold)),
    Frame.select($ => ({ minutesOver: $.delay.sub(threshold) })),
  )

const local = Frame.fromRows([{ delay: 7 }, { delay: 4 }])
const remote = Frame.fromEffect(
  Effect.succeed([{ delay: "8" }]),
  { schema: Input },
)
const run = Effect.all({
  local: local.pipe(alerts(5), Frame.collect),
  remote: remote.pipe(alerts(5), Frame.collect),
})
console.log(JSON.stringify(await Effect.runPromise(run.pipe(Effect.provide(Frame.local)))))
```

```json
{"local":[{"minutesOver":2}],"remote":[{"minutesOver":3}]}
```

`Frame.Transform<Reading, Alert>` is a function generic in the incoming error and environment types. The local path has no schema error. The remote path decodes its text before applying the same threshold. Replace `"8"` with `"late"` to see the decode fail.

## Keep the caller’s columns

The `Frame.select` step makes the output promise precise. If you need to preserve additional fields such as the route or timestamp, declare the minimum input of a named filter. Foldy checks its expression against that concrete type and preserves the caller’s full row in the result.

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"

class Late extends Frame.Filter("Late", {
  requires: { delay: Schema.Number },
  where: $ => $.delay.gt(5),
}) {}
const calls = Frame.fromRows([{ route: "T7", delay: 7 }])
const report = calls.pipe(Frame.where(Late), Frame.collect, Effect.provide(Frame.local))
const rows = await Effect.runPromise(report)
console.log(JSON.stringify(rows.map(r => r.route)))
```

```json
["T7"]
```

## Reuse a smaller part

Use `Frame.field` when the repeated part is one measurement, `Frame.Filter` for a named filter with declared columns and a transformation function for multiple steps. Build expressions from each invocation’s fields. Capturing a previous plan’s expression can fail at validation.

See [how inference works](/foldy/docs/type-inference.md) and [combine fields into a selection](/foldy/docs/optics.md).

## API in this code

[`Frame.Transform`](/foldy/docs/reference/frame/Frame.Transform.md) · [`Frame.where`](/foldy/docs/reference/frame/Frame.where.md) · [`expr.gt`](/foldy/docs/reference/frame/expr.gt.md) · [`Frame.select`](/foldy/docs/reference/frame/Frame.select.md) · [`expr.sub`](/foldy/docs/reference/frame/expr.sub.md) · [`Frame.fromRows`](/foldy/docs/reference/frame/Frame.fromRows.md) · [`Frame.fromEffect`](/foldy/docs/reference/frame/Frame.fromEffect.md) · [`Frame.collect`](/foldy/docs/reference/frame/Frame.collect.md) · [`Frame.local`](/foldy/docs/reference/frame/Frame.local.md) · [`Frame.Filter`](/foldy/docs/reference/frame/Frame.Filter.md)
