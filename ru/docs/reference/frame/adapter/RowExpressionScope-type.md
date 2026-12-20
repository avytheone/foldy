# RowExpressionScope

`@foldy/frame/adapter` · type

Уникальный символ и объект `Frame.Fields` для построения отдельных выражений. При сохранении столбцов храните их вместе.

```ts
import type { RowExpressionScope } from "@foldy/frame/adapter"
```

## TypeScript

```ts
interface RowExpressionScope<A extends object> {
    readonly scope: symbol;
    readonly fields: Fields<A>;
}
```

- [`RowExpressionScope.scope`](/foldy/ru/docs/reference/frame/adapter/RowExpressionScope-type/#member-scope) — Идентификатор для привязки выражений к этому входу. У одноимённого поля из другой области своя ссылка.
- [`RowExpressionScope.fields`](/foldy/ru/docs/reference/frame/adapter/RowExpressionScope-type/#member-fields) — Выражения столбцов, связанные с этой областью. Соберите из них все выражения одной проекции.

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

[`rowExpressionScope`](/foldy/ru/docs/reference/frame/adapter/rowExpressionScope.md) · [`ScopedColumns`](/foldy/ru/docs/reference/frame/adapter/ScopedColumns.md) · [`Frame.Fields`](/foldy/ru/docs/reference/frame/Frame.Fields.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/frame.ts#L39)
