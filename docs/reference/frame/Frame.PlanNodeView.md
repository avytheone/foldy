# Frame.PlanNodeView

`@foldy/frame` · type

One operation in an explanation. IDs are local to the explanation. Named filters can contribute `name`. `fields` lists known columns without reading a source.

```ts
import type { Frame } from "@foldy/frame"
```

`Frame.PlanNodeView`

## TypeScript

```ts
interface PlanNodeView {
    readonly id: string;
    readonly kind: string;
    readonly name?: string;
    readonly inputs: ReadonlyArray<string>;
    readonly fields: ReadonlyArray<string>;
}
```

- [`Frame.PlanNodeView.id`](/foldy/docs/reference/frame/Frame.PlanNodeView/#member-id) — Local identifier such as `n0`. It can change when you edit the plan.
- [`Frame.PlanNodeView.kind`](/foldy/docs/reference/frame/Frame.PlanNodeView/#member-kind) — Operation or source kind, for example `filter` or `fromRows`.
- [`Frame.PlanNodeView.name`](/foldy/docs/reference/frame/Frame.PlanNodeView/#member-name) — Optional name supplied for a filter. Other steps omit it.
- [`Frame.PlanNodeView.inputs`](/foldy/docs/reference/frame/Frame.PlanNodeView/#member-inputs) — IDs of the direct dependencies, in order. A join lists its left input first.
- [`Frame.PlanNodeView.fields`](/foldy/docs/reference/frame/Frame.PlanNodeView/#member-fields) — Output names that can be determined without reading. An empty list can mean the source schema is unknown.

### Other import paths

- `import type { PlanNodeView } from "@foldy/frame/adapter"` · `PlanNodeView`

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

[`Frame.explain`](/foldy/docs/reference/frame/Frame.explain.md) · [`Frame.PlanView`](/foldy/docs/reference/frame/Frame.PlanView.md) · [`Frame.Filter`](/foldy/docs/reference/frame/Frame.Filter.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/internal/explain.ts#L7)
