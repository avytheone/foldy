# FieldRow

`@foldy/stats/adapter` · type

Turn a union of fields into one required row shape. Literal names become keys and lens results their value types. This lets a pipeable analysis infer input requirements from fields alone.

```ts
import type { FieldRow } from "@foldy/stats/adapter"
```

## TypeScript

```ts
type FieldRow<F> = Types.Simplify<Types.UnionToIntersection<F extends Focus<infer V> ? Readonly<Record<F["name"], V>> : never>> extends infer Row extends object ? Row : never;
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Stats } from "@foldy/stats"
import type { FieldReader, FieldRow, Focus, OlsFields } from "@foldy/stats/adapter"

const Row = Schema.Struct({ x: Schema.Number, y: Schema.Number })
const x = Frame.field(Row, "x") satisfies Focus<number>
const y = Frame.field(Row, "y") satisfies FieldReader<(fields: Frame.Fields<typeof Row.Type>) => Frame.Expr<number>>
type Input = FieldRow<typeof x | typeof y>
const options: OlsFields<typeof y, { size: typeof x }> = {
  response: y, predictors: { size: x },
}
const data = Frame.fromRows<Input>([
  { x: 1, y: 3 }, { x: 2, y: 4 }, { x: 3, y: 6 },
])
const fit = await Effect.runPromise(data.pipe(
  Stats.ols(options), Effect.provide(Frame.local),
))
console.log(JSON.stringify(fit.n))
```

Expected output

```json
3
```

## See also

- [Field optics and selections](/foldy/docs/optics.md)

[`Focus`](/foldy/docs/reference/stats/adapter/Focus.md) · [`Frame.field`](/foldy/docs/reference/frame/Frame.field.md) · [`Stats.describe`](/foldy/docs/reference/stats/Stats.describe.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/internal/columns.ts#L44)
