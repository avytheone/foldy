# column

`@foldy/stats/adapter` · function

Resolve a selector or field optic against the supplied field expressions. Give the input role a name for error reporting. Invalid inputs and missing expression nodes throw `InvalidArgument`.

```ts
import { column } from "@foldy/stats/adapter"
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { column } from "@foldy/stats/adapter"

const data = Frame.fromRows([{ seconds: 90 }, { seconds: 120 }])
type Row = Frame.Row<typeof data>
const plan = data.pipe(Frame.select(fields => {
  const duration = column<Row, number>($ => $.seconds, fields, "duration")
  return { minutes: duration.div(60) }
}))
const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Expected output

```json
[{"minutes":1.5},{"minutes":2}]
```

## Behavior

Use the fields of the current projection. An expression created in an unrelated `rowExpressionScope` can have the right TypeScript type and still fail the plan check. The selector runs while building the projection. Division runs when reading it.

## TypeScript

```ts
<A extends object, V>(input: Reader<(fields: Frame.Fields<A>) => Frame.Expr<V>>, fields: Frame.Fields<A>, name: string): Expr<V>
```

### Supporting types

```ts
type Reader<F> = F | FieldReader<F>;
```

## See also

- [Writing an adapter](/foldy/docs/adapters.md)

[`Column`](/foldy/docs/reference/stats/Column.md) · [`selecting`](/foldy/docs/reference/stats/adapter/selecting.md) · [`Frame.select`](/foldy/docs/reference/frame/Frame.select.md) · [`rowExpressionScope`](/foldy/docs/reference/frame/adapter/rowExpressionScope.md) · [`FieldReader`](/foldy/docs/reference/stats/adapter/FieldReader.md) · [`Frame`](/foldy/docs/reference/frame/Frame.md) · [`Frame.Expr`](/foldy/docs/reference/frame/Frame.Expr.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/internal/columns.ts#L75)
