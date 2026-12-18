# Follow the type through a query

An editor can answer three questions before you run anything. Which columns can the next step read? What could prevent this source from producing rows? What must the application supply? Foldy carries the answers separately in `Frame<A, E, R>`.

## Read the intermediate types

Hover over each variable in the following program. The schema deliberately permits missing delays, even though the fixture happens to contain a number.

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"

const Input = Schema.Struct({
  route: Schema.String,
  delay: Schema.NullOr(Schema.Number),
})
const calls = Frame.fromRows([{ route: "T7", delay: 7 }], { schema: Input })
const known = calls.pipe(Frame.requireValues("delay"))
const flagged = known.pipe(Frame.derive($ => ({ late: $.delay.gt(5) })))
const result = flagged.pipe(Frame.select($ => ({ id: $.route, late: $.late })))

type Output = Frame.Row<typeof result>
type SourceFailure = Frame.Error<typeof result>
type Dependencies = Frame.Services<typeof result>

const read = Frame.collect(result).pipe(Effect.provide(Frame.local))
const rows: ReadonlyArray<Output> = await Effect.runPromise(read)
console.log(JSON.stringify(rows))
```

```json
[{"id":"T7","late":true}]
```

| Variable | Fields available to the next step | Fact introduced here |
| --- | --- | --- |
| `calls` | `route: string`, `delay: number \| null` | The schema defines the decoded input |
| `known` | `route: string`, `delay: number` | The required field is present |
| `flagged` | Previous two fields plus `late: boolean` | Comparison of known numbers gives a known answer |
| `result` | `id: string`, `late: boolean` | Projection chooses all output names |

## Change the order

The code below replaces the three lines between `calls` and `type Output`. The arrow shows the row type TypeScript inferred at that line. Will a different ordering change the value, the type, or both?

### Filter first

```text
const known = calls.pipe(Frame.requireValues("delay"))
const flagged = known.pipe(Frame.derive($ => ({ late: $.delay.gt(5) })))
const result = flagged.pipe(Frame.select($ => ({ id: $.route, late: $.late })))
```

- `Frame.Row<typeof known>` → `{ route: string, delay: number }`
- `Frame.Row<typeof flagged>` → `{ delay: number, route: string, late: boolean }`
- `Frame.Row<typeof result>` → `{ id: string, late: boolean }`

```json
[{"id":"T7","late":true}]
```

The comparison sees a number. The new column is always a boolean.

### Compare first

```text
const flagged = calls.pipe(Frame.derive($ => ({ late: $.delay.gt(5) })))
const known = flagged.pipe(Frame.requireValues("delay"))
const result = known.pipe(Frame.select($ => ({ id: $.route, late: $.late })))
```

- `Frame.Row<typeof flagged>` → `{ delay: number | null, route: string, late: boolean | null }`
- `Frame.Row<typeof known>` → `{ late: boolean | null, route: string, delay: number }`
- `Frame.Row<typeof result>` → `{ id: string, late: boolean | null }`

```json
[{"id":"T7","late":true}]
```

The very same row comes out. The compiler still allows a missing result because the comparison saw a nullable delay.

### Project first

```text
const ids = calls.pipe(Frame.select($ => ({ id: $.route })))
const result = ids.pipe(Frame.derive($ => ({ late: $.delay.gt(5) })))
```

- `Frame.Row<typeof ids>` → `{ id: string }`

```text
TS2339 Property 'delay' does not exist on type 'Fields<Values<{ readonly id: Expr<string, "row">; }>>'.
```

The projection kept only id. Calculate late before discarding delay, or keep delay in the projection.

This fixture contains only a known delay. TypeScript also has to account for every input the schema permits. `Frame.requireValues("delay")` narrows exactly one column. A comparison stored earlier in `late` keeps its original type. If you drop `delay` entirely, TypeScript catches the reference to a missing column before execution.

`Output` is the last row shape. `SourceFailure` is still `Schema.SchemaError` because the first step decodes the array. `Dependencies` is `never` because this schema needs no service to decode. These are **source** properties. `Frame.collect` additionally needs `Frame.Executor` and can fail with `Frame.Failure`. The type of `read` after providing the layer is an Effect with no remaining requirements.

There is one point in a query where all three helpers return `never`. Between `Frame.groupBy` and `Frame.summarize` the type is `Frame.Grouped<A, K, E, R>`. The grouping key `K` is known but the output columns are still undecided. The error and service types survive grouping. Ask for them on the input frame or the summary.

## Keep the evidence the next step needs

The builder in `Frame.select` learns the incoming type from its position in the pipe. A standalone callback can use `Frame.Fields<Output>` as its parameter. If you reuse the whole transformation across sources, preserve their error and service types with `Frame.Transform` or generic parameters. Writing `Frame<Output>` explicitly defaults both channels to `never`.

A common source of errors is moving a literal into a variable. In a join, `on: ["route"]` inside the call is inferred as a fixed list. An independent object can widen it to `string[]`, which could be empty or contain any name. Add `as const` to the options object to retain the literal types.

## Read a compiler complaint as a question

- **Property does not exist.** Which projection removed it, or which summary changed the unit of a row? Inspect `Frame.Row` immediately before the failure.
- **No overload matches this call.** Check the receiver first. Row expressions and group expressions belong in different places. For an optional sort column, normalize undefined with `$.delay.fillNull(null).asc()`.
- **A requirement remains when running the Effect.** Read the environment of the final Effect. A file source and an executor may need two different layers.

Type checking catches a misspelled field. It cannot catch a delay measured in seconds when the threshold is in minutes. Preserve useful names and [validate external input](/foldy/docs/validate-input.md). See the [complete reusable transformation](/foldy/docs/reuse-transform.md).

## API in this code

[`Frame.fromRows`](/foldy/docs/reference/frame/Frame.fromRows.md) · [`Frame.requireValues`](/foldy/docs/reference/frame/Frame.requireValues.md) · [`Frame.derive`](/foldy/docs/reference/frame/Frame.derive.md) · [`expr.gt`](/foldy/docs/reference/frame/expr.gt.md) · [`Frame.select`](/foldy/docs/reference/frame/Frame.select.md) · [`Frame.Row`](/foldy/docs/reference/frame/Frame.Row.md) · [`Frame.Error`](/foldy/docs/reference/frame/Frame.Error.md) · [`Frame.Services`](/foldy/docs/reference/frame/Frame.Services.md) · [`Frame.collect`](/foldy/docs/reference/frame/Frame.collect.md) · [`Frame.local`](/foldy/docs/reference/frame/Frame.local.md)
