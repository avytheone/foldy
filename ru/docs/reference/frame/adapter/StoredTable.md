# StoredTable

`@foldy/frame/adapter` · type

Строки снимка, сведения о доступных столбцах и отдельная информация о столбцах, объявленных до чтения. Выведенные и объявленные имена могут отличаться.

```ts
import type { StoredTable } from "@foldy/frame/adapter"
```

## TypeScript

```ts
interface StoredTable {
    readonly rows: ReadonlyArray<object>;
    readonly columns: ColumnNames;
    readonly declaredColumns: ColumnNames;
}
```

- [`StoredTable.rows`](/foldy/ru/docs/reference/frame/adapter/StoredTable/#member-rows) — Строки, сохранённые при материализации. Работайте с ними внутри области, которой принадлежит снимок.
- [`StoredTable.columns`](/foldy/ru/docs/reference/frame/adapter/StoredTable/#member-columns) — Имена, известные после выполнения. Могут быть выведены по сохранённым строкам.
- [`StoredTable.declaredColumns`](/foldy/ru/docs/reference/frame/adapter/StoredTable/#member-declaredColumns) — Имена, доступные до чтения. Значение `undefined` означает, что при подготовке плана полный список был неизвестен.

### Типы из сигнатуры

```ts
type ColumnNames = ReadonlySet<string> | undefined;
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import type {
  Plan, MaterializedPlan, StoredTable, Operation,
} from "@foldy/frame/adapter"

const input: Plan<never, never> = {
  _tag: "Rows", scope: Symbol(), read: Effect.succeed([{ n: 1 }]),
}
const operation: Operation = { _tag: "Limit", rows: 1 }
const read = Effect.gen(function* () {
  const engine = yield* Frame.Executor
  const snapshot: MaterializedPlan = yield* engine.materialize({
    _tag: "Step", input, scope: Symbol(), operation,
  })
  const table: StoredTable = yield* snapshot.open
  return table.rows
})
const run = read.pipe(Effect.scoped, Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(run)))
```

Результат

```json
[{"n":1}]
```

## См. также

- [Свой адаптер](/foldy/ru/docs/adapters.md)

[`MaterializedPlan`](/foldy/ru/docs/reference/frame/adapter/MaterializedPlan.md) · [`Frame.Materialized`](/foldy/ru/docs/reference/frame/Frame.Materialized.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/internal/plan.ts#L56)
