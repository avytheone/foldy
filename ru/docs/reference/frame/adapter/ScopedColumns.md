# ScopedColumns

`@foldy/frame/adapter` · type

Область и упорядоченный массив пар из имени столбца и выражения. Параметр `V` ограничивает значения ячеек, `N` — имена столбцов.

```ts
import type { ScopedColumns } from "@foldy/frame/adapter"
```

## TypeScript

```ts
interface ScopedColumns<V = unknown, N extends string = string> {
    readonly scope: symbol;
    readonly entries: ReadonlyArray<readonly [
        name: N,
        expression: Expr<V>
    ]>;
}
```

- [`ScopedColumns.scope`](/foldy/ru/docs/reference/frame/adapter/ScopedColumns/#member-scope) — Идентификатор для привязки выражений к этому входу. У одноимённого поля из другой области своя ссылка.
- [`ScopedColumns.entries`](/foldy/ru/docs/reference/frame/adapter/ScopedColumns/#member-entries) — Упорядоченные пары имени выходного столбца и выражения. Каждое вычисляется по исходному входу проекции.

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

## См. также

- [Свой адаптер](/foldy/ru/docs/adapters.md)

[`rowExpressionScope`](/foldy/ru/docs/reference/frame/adapter/rowExpressionScope.md) · [`selectFloat64`](/foldy/ru/docs/reference/frame/adapter/selectFloat64.md) · [`extendFloat64`](/foldy/ru/docs/reference/frame/adapter/extendFloat64.md) · [`Frame.Expr`](/foldy/ru/docs/reference/frame/Frame.Expr.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/internal/plan.ts#L8)
