# Frame.explain

`@foldy/frame` · function

Inspect the logical plan synchronously. No source, decoder, layer or executor is opened.

```ts
import { Frame } from "@foldy/frame"
```

```text
Frame.explain(plan)
plan.pipe(Frame.explain)
```

Result `Frame.PlanView`

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

### Direct call

```ts
import { Frame } from "@foldy/frame"

const plan = Frame.fromRows([{ x: 1 }]).pipe(Frame.limit(1))
const view: Frame.PlanView = Frame.explain(plan)
const steps = view.nodes.map((node: Frame.PlanNodeView) => node.kind)
console.log(JSON.stringify({ steps, root: view.root }))
```

### In a pipe

```ts
import { Frame } from "@foldy/frame"

const plan = Frame.fromRows([{ x: 1 }]).pipe(Frame.limit(1))
const view: Frame.PlanView = plan.pipe(Frame.explain)
const steps = view.nodes.map((node: Frame.PlanNodeView) => node.kind)
console.log(JSON.stringify({ steps, root: view.root }))
```

### Expected output of either program

```json
{"steps":["fromRows","limit"],"root":"n1"}
```

## Behavior

Read `root` as a node ID and follow `inputs` backward. The same input reused twice has a single node. `requires` lists plan capabilities such as `agg.mean`. It is not a list of Effect services. Use `Frame.Services` for source requirements.

No sample is taken. Fields may be unknown even on a nonempty array. Neither successful inspection nor a printed field name guarantees executor support or data validity.

## TypeScript

```ts
(input: Frame<object, unknown, unknown>): PlanView
```

### Other import paths

- `import type { explain } from "@foldy/frame/adapter"` · `typeof explain`

## See also

- [From a plan to a result](/foldy/docs/execution-model.md)

- [Plan a Parquet report](/foldy/docs/examples/io/parquet.md)

[`Frame.check`](/foldy/docs/reference/frame/Frame.check.md) · [`Frame.PlanView`](/foldy/docs/reference/frame/Frame.PlanView.md) · [`Frame.PlanNodeView`](/foldy/docs/reference/frame/Frame.PlanNodeView.md) · [`Frame`](/foldy/docs/reference/frame/Frame.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/frame.ts#L416)
