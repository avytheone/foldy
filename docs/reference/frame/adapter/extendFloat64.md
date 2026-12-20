# extendFloat64

`@foldy/frame/adapter` · function

Evaluate finite numeric bindings, then use them to append finite numeric output columns without overwriting existing names.

```ts
import { extendFloat64 } from "@foldy/frame/adapter"
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { rowExpressionScope, extendFloat64 } from "@foldy/frame/adapter"

const input = rowExpressionScope<{ x: number }>()
const bound = rowExpressionScope<{ a: number }>()
const plan = extendFloat64(Frame.fromRows([{ x: 2 }]), {
  _tag: "Extend",
  bindings: { scope: input.scope, entries: [["a", input.fields.x]] },
  columns: { scope: bound.scope, entries: [["y", bound.fields.a.add(1)]] },
})
const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Expected output

```json
[{"x":2,"y":3}]
```

## Behavior

Use distinct scopes for inputs and bound names. An `Invalid` descriptor or a declared collision gives `Frame.InvalidPlan`. A runtime collision gives `projection-column-collision`. Missing or nonfinite values give `finite-projection-binding` or `finite-projection-result`. Failures surface when the frame runs.

## TypeScript

```ts
<A extends object, E, R, N extends string>(input: Frame<A, E, R>, projection: Float64Extension<N>): Frame<A & Readonly<Record<N, number>>, E, R>
```

### Supporting types

```ts
type Float64Extension<N extends string = string> = {
    readonly _tag: "Extend";
    readonly bindings: ScopedColumns<number | null | undefined>;
    readonly columns: ScopedColumns<number, N>;
} | {
    readonly _tag: "Invalid";
    readonly message: string;
};
```

## Troubleshooting

- [`projection-column-collision`](/foldy/docs/troubleshooting/#projection-column-collision) — A scoring output name already exists on a row. Choose a fresh `as` or axis name.
- [`finite-projection-binding`](/foldy/docs/troubleshooting/#finite-projection-binding) — A model input evaluated to a missing, nonnumeric or nonfinite value. Check the scoring expressions and data.
- [`finite-projection-result`](/foldy/docs/troubleshooting/#finite-projection-result) — A predicted value or component score is nonfinite. Check scale, exposure and extrapolation.

## See also

- [Writing an adapter](/foldy/docs/adapters.md)

[`selectFloat64`](/foldy/docs/reference/frame/adapter/selectFloat64.md) · [`ScopedColumns`](/foldy/docs/reference/frame/adapter/ScopedColumns.md) · [`Stats.predict`](/foldy/docs/reference/stats/Stats.predict.md) · [`Frame`](/foldy/docs/reference/frame/Frame.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/frame.ts#L62)
