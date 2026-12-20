# Frame.InvalidPlan

`@foldy/frame` · class

The query or its options are invalid. Inspect `message` and repair the plan before retrying.

```ts
import { Frame } from "@foldy/frame"
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const data = Frame.fromRows([{ x: 0 }])
const failure = Frame.check(data.pipe(Frame.limit(-1))).pipe(
  Effect.flip,
  Effect.provide(Frame.local),
)
const error: Frame.Failure = await Effect.runPromise(failure)
console.log(JSON.stringify(error instanceof Frame.InvalidPlan && error._tag))
```

Expected output

```json
"InvalidPlan"
```

## Behavior

Examples include a negative limit, reusing an expression from another query or colliding join columns. `Frame.check` catches known structural problems with no source read. With unknown columns a conflict may only become visible during execution.

## TypeScript

```ts
new (args: { readonly message: string; }): InvalidPlan
```

```ts
message: string
_tag: "InvalidPlan"
```

- [`Frame.InvalidPlan._tag`](/foldy/docs/reference/frame/Frame.InvalidPlan/#member-_tag) — Discriminant for `Effect.catchTag`. Match the literal shown in the type.
- [`Frame.InvalidPlan.message`](/foldy/docs/reference/frame/Frame.InvalidPlan/#member-message) — Text for a diagnostic. Base program logic on the tag and any structured fields.

### Other import paths

- `import type { InvalidPlan } from "@foldy/frame/adapter"` · `InvalidPlan`

## Troubleshooting

- [`Frame.InvalidPlan`](/foldy/docs/troubleshooting/#Frame.InvalidPlan) — Inspect the message, parameters, conflicting output names and expressions reused from another scope. Reproduce with `Frame.check`.

## See also

- [From a plan to a result](/foldy/docs/execution-model.md)

[`Frame.check`](/foldy/docs/reference/frame/Frame.check.md) · [`Frame.DataViolation`](/foldy/docs/reference/frame/Frame.DataViolation.md) · [`Frame.explain`](/foldy/docs/reference/frame/Frame.explain.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/errors.ts#L3)
