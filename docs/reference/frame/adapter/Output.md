# Output

`@foldy/frame/adapter` · type

The requested array read. Preview allows truncation at `rows`. Collect must fail if `maxRows` is present and the output exceeds it.

```ts
import type { Output } from "@foldy/frame/adapter"
```

## TypeScript

```ts
type Output = {
    readonly _tag: "Preview";
    readonly rows: number;
} | {
    readonly _tag: "Collect";
    readonly maxRows: number | undefined;
};
```

- [`Output._tag`](/foldy/docs/reference/frame/adapter/Output/#member-_tag) — A `Preview` requests a prefix. A `Collect` must return the entire result or fail when the limit is exceeded.

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect, Layer } from "effect"
import { Frame } from "@foldy/frame"
import type { Plan, Output } from "@foldy/frame/adapter"

const calls: string[] = []
const log = <E, R>(plan: Plan<E, R>, output: Output) =>
  calls.push(plan._tag + "/" + output._tag)

const traced = Layer.effect(Frame.Executor,
  Frame.Executor.useSync(base => Frame.Executor.of({
    ...base,
    execute: (plan, out) => {
      log(plan, out)
      return base.execute(plan, out)
    },
  })),
).pipe(Layer.provide(Frame.local))

const rows = Frame.fromRows([{ id: 1 }])
const task = Effect.all([Frame.preview(rows, { rows: 1 }), Frame.collect(rows)])
await Effect.runPromise(task.pipe(Effect.provide(traced)))
console.log(JSON.stringify(calls))
```

Expected output

```json
["Rows/Preview","Rows/Collect"]
```

## See also

- [Writing an adapter](/foldy/docs/adapters.md)

[`Plan`](/foldy/docs/reference/frame/adapter/Plan.md) · [`Frame.collect`](/foldy/docs/reference/frame/Frame.collect.md) · [`Frame.preview`](/foldy/docs/reference/frame/Frame.preview.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/internal/plan.ts#L118)
