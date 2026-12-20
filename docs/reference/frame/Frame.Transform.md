# Frame.Transform

`@foldy/frame` · type

A reusable transformation from row type `A` to `B`. Both source parameters stay generic so the same function works with different errors and services.

```ts
import type { Frame } from "@foldy/frame"
```

`Frame.Transform`

## TypeScript

```ts
type Transform<A extends object, B extends object = A> = <E, R>(input: Frame<A, E, R>) => Frame<B, E, R>;
```

### Other import paths

- `import type { Transform } from "@foldy/frame/adapter"` · `Transform`

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

type Input = { x: number }
type Output = { cost: number }
const price: Frame.Transform<Input, Output> =
  Frame.select($ => ({ cost: $.x.mul(5) }))
const plan = Frame.fromRows([{ x: 2 }]).pipe(price)

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Expected output

```json
[{"cost":10}]
```

## Behavior

`B` defaults to `A`. For a projection that changes shape, declare the output explicitly. To retain extra fields when filtering wider rows, use a generic input or a named `Frame.Filter`.

## See also

- [Reuse a typed transformation](/foldy/docs/reuse-transform.md)

[`Frame.select`](/foldy/docs/reference/frame/Frame.select.md) · [`Frame.Filter`](/foldy/docs/reference/frame/Frame.Filter.md) · [`Frame.derive`](/foldy/docs/reference/frame/Frame.derive.md) · [`Frame`](/foldy/docs/reference/frame/Frame.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/frame.ts#L25)
