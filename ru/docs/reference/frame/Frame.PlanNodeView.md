# Frame.PlanNodeView

`@foldy/frame` · type

Одна операция в описании плана. Идентификаторы действуют в пределах этого описания. Именованный фильтр может добавить `name`. В `fields` попадают известные без чтения столбцы.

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

- [`Frame.PlanNodeView.id`](/foldy/ru/docs/reference/frame/Frame.PlanNodeView/#member-id) — Локальный идентификатор, например `n0`. При изменении плана может смениться.
- [`Frame.PlanNodeView.kind`](/foldy/ru/docs/reference/frame/Frame.PlanNodeView/#member-kind) — Вид операции или источника, например `filter` или `fromRows`.
- [`Frame.PlanNodeView.name`](/foldy/ru/docs/reference/frame/Frame.PlanNodeView/#member-name) — Имя фильтра, если оно задано. У других шагов отсутствует.
- [`Frame.PlanNodeView.inputs`](/foldy/ru/docs/reference/frame/Frame.PlanNodeView/#member-inputs) — Идентификаторы непосредственных входов по порядку. У соединения первым указан левый вход.
- [`Frame.PlanNodeView.fields`](/foldy/ru/docs/reference/frame/Frame.PlanNodeView/#member-fields) — Имена выходных полей, которые удалось определить без чтения. Пустой список может означать, что схема источника неизвестна.

### Другие пути импорта

- `import type { PlanNodeView } from "@foldy/frame/adapter"` · `PlanNodeView`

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

[`Frame.explain`](/foldy/ru/docs/reference/frame/Frame.explain.md) · [`Frame.PlanView`](/foldy/ru/docs/reference/frame/Frame.PlanView.md) · [`Frame.Filter`](/foldy/ru/docs/reference/frame/Frame.Filter.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/internal/explain.ts#L7)
