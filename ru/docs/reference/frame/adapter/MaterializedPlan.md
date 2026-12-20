# MaterializedPlan

`@foldy/frame/adapter` · type

Узел снимка, который возвращает исполнитель. Метод `open` выдаёт сохранённую таблицу, пока действует область. Затем он даёт `Frame.ExpiredMaterialization`.

```ts
import type { MaterializedPlan } from "@foldy/frame/adapter"
```

## TypeScript

```ts
type MaterializedPlan = Extract<Plan<never, never>, {
    _tag: "Materialized";
}>;
```

```ts
scope: symbol
exact?: boolean | undefined
columns: ColumnNames
open: Effect.Effect<StoredTable, ExpiredMaterialization, never>
```

- [`MaterializedPlan._tag`](/foldy/ru/docs/reference/frame/adapter/MaterializedPlan/#member-_tag) — Признак снимка, принадлежащего области выполнения.
- [`MaterializedPlan.exact`](/foldy/ru/docs/reference/frame/adapter/MaterializedPlan/#member-exact) — Действует ли здесь точная рациональная арифметика. Совместимый исполнитель должен соблюдать заданный режим вычислений.
- [`MaterializedPlan.scope`](/foldy/ru/docs/reference/frame/adapter/MaterializedPlan/#member-scope) — Идентификатор для привязки выражений к этому входу. У одноимённого поля из другой области своя ссылка.
- [`MaterializedPlan.open`](/foldy/ru/docs/reference/frame/adapter/MaterializedPlan/#member-open) — Effect, возвращающий `StoredTable` в пределах срока жизни снимка. Позднее открытие даёт `Frame.ExpiredMaterialization`.
- [`MaterializedPlan.columns`](/foldy/ru/docs/reference/frame/adapter/MaterializedPlan/#member-columns) — Имена столбцов, известные после сохранения результата. Если множества нет, имена неизвестны.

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

[`StoredTable`](/foldy/ru/docs/reference/frame/adapter/StoredTable.md) · [`Frame.materialize`](/foldy/ru/docs/reference/frame/Frame.materialize.md) · [`Frame.ExecutorService`](/foldy/ru/docs/reference/frame/Frame.ExecutorService.md) · [`Plan`](/foldy/ru/docs/reference/frame/adapter/Plan.md) · [`Frame.ExpiredMaterialization`](/foldy/ru/docs/reference/frame/Frame.ExpiredMaterialization.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/internal/plan.ts#L112)
