# Frame.PlanView

`@foldy/frame` · type

Описание графа только для чтения. Поле `root` называет конечный узел. В `nodes` входы идут раньше потребителей. В `requires` перечислены необходимые операции исполнителя.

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

- [`Frame.PlanView.root`](/foldy/ru/docs/reference/frame/Frame.PlanView/#member-root) — Идентификатор узла результата. По `inputs` от него можно пройти к источникам.
- [`Frame.PlanView.nodes`](/foldy/ru/docs/reference/frame/Frame.PlanView/#member-nodes) — Входы идут раньше использующих их узлов. Один объект плана в двух ветвях представлен одним узлом. При выполнении он может читаться несколько раз.
- [`Frame.PlanView.requires`](/foldy/ru/docs/reference/frame/Frame.PlanView/#member-requires) — Уникальные обозначения операций, необходимых плану. Зависимости Effect видны в `Frame.Services`. Конкретный исполнитель проверяйте через `Frame.check`.

### Другие пути импорта

- `import type { PlanView } from "@foldy/frame/adapter"` · `PlanView`

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Frame } from "@foldy/frame"

const plan = Frame.fromRows([{ x: 1 }]).pipe(Frame.limit(1))
const view: Frame.PlanView = Frame.explain(plan)
const steps = view.nodes.map((node: Frame.PlanNodeView) => node.kind)
console.log(JSON.stringify({ steps, root: view.root }))
```

Результат

```json
{"steps":["fromRows","limit"],"root":"n1"}
```

## См. также

- [От плана к результату](/foldy/ru/docs/execution-model.md)

[`Frame.explain`](/foldy/ru/docs/reference/frame/Frame.explain.md) · [`Frame.PlanNodeView`](/foldy/ru/docs/reference/frame/Frame.PlanNodeView.md) · [`Frame.check`](/foldy/ru/docs/reference/frame/Frame.check.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/internal/explain.ts#L15)
