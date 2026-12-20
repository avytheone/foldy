# SeriesPlan

`@foldy/frame/adapter` · type

An executor sees either raw `Values` or a `Column` referencing a frame plan and expression. Only the latter needs source execution.

```ts
import type { SeriesPlan } from "@foldy/frame/adapter"
```

## TypeScript

```ts
type SeriesPlan<A, E, R> = {
    readonly _tag: "Values";
    readonly values: ReadonlyArray<A>;
} | {
    readonly _tag: "Column";
    readonly input: Plan<E, R>;
    readonly expression: Expr<A>;
};
```

- [`SeriesPlan._tag`](/foldy/docs/reference/frame/adapter/SeriesPlan/#member-_tag) — `Values` holds an array. `Column` refers to an expression on an input plan and retains its errors and requirements.

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import type { SeriesPlan, QuantileSpec } from "@foldy/frame/adapter"

const plan: SeriesPlan<number, never, never> = {
  _tag: "Values", values: [1, 3],
}
const spec: QuantileSpec = { p: 0.5, method: "linear", empty: "null" }
const read = Frame.Executor.use(engine => engine.quantile<never, never>(plan, spec))
const result = await Effect.runPromise(read.pipe(Effect.provide(Frame.local)))
console.log(JSON.stringify(result))
```

Expected output

```json
2
```

## See also

- [Writing an adapter](/foldy/docs/adapters.md)

[`Frame.Series`](/foldy/docs/reference/frame/Frame.Series-type.md) · [`QuantileSpec`](/foldy/docs/reference/frame/adapter/QuantileSpec.md) · [`Plan`](/foldy/docs/reference/frame/adapter/Plan.md) · [`Frame.Expr`](/foldy/docs/reference/frame/Frame.Expr.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/internal/plan.ts#L114)
