# Num

`@foldy/frame` · namespace

Numeric operations on Frame expressions. Use the existing expression methods for arithmetic.

```ts
import { Num } from "@foldy/frame"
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

## TypeScript

[`Num.abs`](/foldy/docs/reference/frame/Num.abs.md)

## See also

- [Expressions](/foldy/docs/expressions.md)

[`Num.abs`](/foldy/docs/reference/frame/Num.abs.md) · [`Frame.ratio`](/foldy/docs/reference/frame/Frame.ratio.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/num.ts#L1)
