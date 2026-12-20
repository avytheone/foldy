# Frame.Filter

`@foldy/frame` · function

Return a class naming a reusable predicate on decoded columns. The name appears in the plan.

```ts
import { Frame } from "@foldy/frame"
```

```text
class Active extends Frame.Filter("Active", options) {}
plan.pipe(Frame.where(Active))
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"

class Active extends Frame.Filter("Active", {
  requires: { balance: Schema.Number },
  where: $ => $.balance.gt(0),
}) {}
const plan = Frame.fromRows([
  { id: 1, balance: 0 }, { id: 2, balance: 4 },
]).pipe(Frame.where(Active))

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Expected output

```json
[{"id":2,"balance":4}]
```

## Behavior

`requires` constrains the input type and does no decoding. `where` builds a boolean or nullable boolean expression on those fields. Pass the class itself to `Frame.where`. Additional columns and the original source requirements survive. Only true keeps a row.

## TypeScript

```ts
<const C extends ColumnSchemas>(name: string, options: { readonly requires: C; readonly where: Predicate<RequiredColumns<C>>; }): NamedFilter<RequiredColumns<C>>
```

### Supporting types

```ts
type Predicate<A extends object> = (fields: Fields<A>) => Expr<boolean | null>;
```

### Other import paths

- `import type { Filter } from "@foldy/frame/adapter"` · `typeof Filter`

## See also

- [Reuse a typed transformation](/foldy/docs/reuse-transform.md)

- [Clean up the catalog](/foldy/docs/examples/frame/catalog.md)
- [Move the report to Parquet](/foldy/docs/examples/polars/parquet-report.md)

[`Frame.where`](/foldy/docs/reference/frame/Frame.where.md) · [`NamedFilter`](/foldy/docs/reference/frame/adapter/NamedFilter.md) · [`Selection.where`](/foldy/docs/reference/frame/selection/Selection.where.md) · [`Frame.explain`](/foldy/docs/reference/frame/Frame.explain.md) · [`ColumnSchemas`](/foldy/docs/reference/frame/adapter/ColumnSchemas.md) · [`Frame.Fields`](/foldy/docs/reference/frame/Frame.Fields.md) · [`Frame.Expr`](/foldy/docs/reference/frame/Frame.Expr.md) · [`RequiredColumns`](/foldy/docs/reference/frame/adapter/RequiredColumns.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/frame.ts#L138)
