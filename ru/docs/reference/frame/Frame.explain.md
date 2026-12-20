# Frame.explain

`@foldy/frame` · function

Синхронно показывает логический план. Источники и декодеры не запускаются, слои и исполнитель не нужны.

```ts
import { Frame } from "@foldy/frame"
```

```text
Frame.explain(plan)
plan.pipe(Frame.explain)
```

Результат `Frame.PlanView`

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

### Прямой вызов

```ts
import { Frame } from "@foldy/frame"

const plan = Frame.fromRows([{ x: 1 }]).pipe(Frame.limit(1))
const view: Frame.PlanView = Frame.explain(plan)
const steps = view.nodes.map((node: Frame.PlanNodeView) => node.kind)
console.log(JSON.stringify({ steps, root: view.root }))
```

### Внутри pipe

```ts
import { Frame } from "@foldy/frame"

const plan = Frame.fromRows([{ x: 1 }]).pipe(Frame.limit(1))
const view: Frame.PlanView = plan.pipe(Frame.explain)
const steps = view.nodes.map((node: Frame.PlanNodeView) => node.kind)
console.log(JSON.stringify({ steps, root: view.root }))
```

### Результат обоих вариантов

```json
{"steps":["fromRows","limit"],"root":"n1"}
```

## Поведение

Начните с идентификатора узла `root` и двигайтесь по `inputs` к входам. Один и тот же вход, использованный дважды, представлен одним узлом. В `requires` перечислены операции плана, например `agg.mean`. Сервисы источника показывает тип `Frame.Services`.

Чтения образца нет. Поля могут быть неизвестны даже для непустого массива. Успешный разбор плана и наличие имени поля не гарантируют поддержки исполнителем и корректности данных.

## TypeScript

```ts
(input: Frame<object, unknown, unknown>): PlanView
```

### Другие пути импорта

- `import type { explain } from "@foldy/frame/adapter"` · `typeof explain`

## См. также

- [От плана к результату](/foldy/ru/docs/execution-model.md)

- [Составить план отчёта по Parquet](/foldy/ru/docs/examples/io/parquet.md)

[`Frame.check`](/foldy/ru/docs/reference/frame/Frame.check.md) · [`Frame.PlanView`](/foldy/ru/docs/reference/frame/Frame.PlanView.md) · [`Frame.PlanNodeView`](/foldy/ru/docs/reference/frame/Frame.PlanNodeView.md) · [`Frame`](/foldy/ru/docs/reference/frame/Frame.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/frame.ts#L416)
