# Frame.PlanView

`@foldy/frame` · type

A read-only graph description. `root` names the last node, `nodes` lists input nodes before consumers and `requires` lists execution capabilities.

```ts
import type { Frame } from "@foldy/frame"
```

`Frame.PlanView`

## TypeScript

```ts
interface PlanView {
    readonly root: string;
    readonly nodes: ReadonlyArray<PlanNodeView>;
    readonly requires: ReadonlyArray<string>;
}
```

- [`Frame.PlanView.root`](/foldy/docs/reference/frame/Frame.PlanView/#member-root) — ID of the result node. Follow `inputs` from here to trace the result back to its sources.
- [`Frame.PlanView.nodes`](/foldy/docs/reference/frame/Frame.PlanView/#member-nodes) — Dependencies precede consumers. Two branches sharing the same plan object refer to a single node. Execution can still read it more than once.
- [`Frame.PlanView.requires`](/foldy/docs/reference/frame/Frame.PlanView/#member-requires) — Distinct operation identifiers needed by this plan. For Effect dependencies inspect `Frame.Services`. To check a specific executor use `Frame.check`.

### Other import paths

- `import type { PlanView } from "@foldy/frame/adapter"` · `PlanView`

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Frame } from "@foldy/frame"

const plan = Frame.fromRows([{ x: 1 }]).pipe(Frame.limit(1))
const view: Frame.PlanView = Frame.explain(plan)
const steps = view.nodes.map((node: Frame.PlanNodeView) => node.kind)
console.log(JSON.stringify({ steps, root: view.root }))
```

Expected output

```json
{"steps":["fromRows","limit"],"root":"n1"}
```

## See also

- [From a plan to a result](/foldy/docs/execution-model.md)

[`Frame.explain`](/foldy/docs/reference/frame/Frame.explain.md) · [`Frame.PlanNodeView`](/foldy/docs/reference/frame/Frame.PlanNodeView.md) · [`Frame.check`](/foldy/docs/reference/frame/Frame.check.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/internal/explain.ts#L15)
