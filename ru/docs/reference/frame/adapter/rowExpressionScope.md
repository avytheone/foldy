# rowExpressionScope

`@foldy/frame/adapter` · function

Создаёт контекст выражений без источника и исполнителя. У каждого вызова своя область даже при одинаковых типах строки.

```ts
import { rowExpressionScope } from "@foldy/frame/adapter"
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import {
  rowExpressionScope, selectFloat64, type RowExpressionScope, type ScopedColumns,
} from "@foldy/frame/adapter"

const input: RowExpressionScope<{ x: number }> = rowExpressionScope()
const columns: ScopedColumns = {
  scope: input.scope, entries: [["y", input.fields.x.mul(2)]],
}
const plan = selectFloat64(Frame.fromRows([{ x: 2 }]), columns)
const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Результат

```json
[{"y":4}]
```

## Поведение

Стройте все выражения по полученным `fields` и передавайте `scope` в проекцию. Смешение контекстов может привести к `Frame.InvalidPlan`. Строки при построении не читаются.

## TypeScript

```ts
<A extends object>(): RowExpressionScope<A>
```

## См. также

- [Свой адаптер](/foldy/ru/docs/adapters.md)

[`RowExpressionScope`](/foldy/ru/docs/reference/frame/adapter/RowExpressionScope-type.md) · [`selectFloat64`](/foldy/ru/docs/reference/frame/adapter/selectFloat64.md) · [`expressionNode`](/foldy/ru/docs/reference/frame/adapter/expressionNode.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/frame.ts#L45)
