# Plan

`@foldy/frame/adapter` · type

Протокол плана для исполнителя. У каждого узла есть область и признак вида. При обходе входов сохраняйте типы ошибок и сервисов источника.

```ts
import type { Plan } from "@foldy/frame/adapter"
```

## TypeScript

```ts
type Plan<E, R> = {
    readonly scope: symbol;
    readonly exact?: boolean | undefined;
} & ({
    readonly _tag: "Rows";
    readonly origin?: "fromRows" | "fromEffect";
    readonly read: Effect.Effect<ReadonlyArray<object>, E, R>;
    readonly schema?: SchemaAST.AST | undefined;
} | {
    readonly _tag: "Stream";
    readonly rows: Stream.Stream<object, E, R>;
    readonly schema?: SchemaAST.AST | undefined;
} | {
    readonly _tag: "External";
    readonly source: ExternalSource;
} | {
    readonly _tag: "Join";
    readonly left: Plan<E, R>;
    readonly right: Plan<E, R>;
    readonly options: JoinOptions;
} | (Address & {
    readonly input: Plan<E, R>;
}) | {
    readonly _tag: "Concat";
    readonly inputs: ReadonlyArray<Plan<E, R>>;
} | {
    readonly _tag: "Pivot";
    readonly input: Plan<E, R>;
    readonly options: PivotOptions;
} | {
    readonly _tag: "Unpivot";
    readonly input: Plan<E, R>;
    readonly options: UnpivotOptions;
} | {
    readonly _tag: "Distinct";
    readonly input: Plan<E, R>;
    readonly fields: ReadonlyArray<string>;
} | {
    readonly _tag: "DropDuplicates";
    readonly input: Plan<E, R>;
    readonly options: DropDuplicatesOptions;
} | {
    readonly _tag: "Diff";
    readonly before: Plan<E, R>;
    readonly after: Plan<E, R>;
    readonly options: DiffOptions;
} | {
    readonly _tag: "Arithmetic";
    readonly input: Plan<E, R>;
    readonly options: ArithmeticOptions;
} | {
    readonly _tag: "Float64Projection";
    readonly input: Plan<E, R>;
    readonly projection: Float64Projection;
} | {
    readonly _tag: "Materialized";
    readonly columns: ColumnNames;
    readonly open: Effect.Effect<StoredTable, ExpiredMaterialization>;
} | {
    readonly _tag: "GroupBy";
    readonly input: Plan<E, R>;
    readonly keys: Columns;
} | {
    readonly _tag: "Step";
    readonly input: Plan<E, R>;
    readonly operation: Operation;
});
```

- [`Plan._tag`](/foldy/ru/docs/reference/frame/adapter/Plan/#member-_tag) — Перед обходом различите варианты источника, шага с одним входом и плана с несколькими входами.
- [`Plan.exact`](/foldy/ru/docs/reference/frame/adapter/Plan/#member-exact) — Действует ли здесь точная рациональная арифметика. Совместимый исполнитель должен соблюдать заданный режим вычислений.
- [`Plan.scope`](/foldy/ru/docs/reference/frame/adapter/Plan/#member-scope) — Идентификатор для привязки выражений к этому входу. У одноимённого поля из другой области своя ссылка.

### Типы из сигнатуры

```ts
interface JoinOptions {
    readonly on: ReadonlyArray<string>;
    readonly how: "left" | "inner" | "semi" | "anti";
    readonly cardinality: JoinCardinality;
}
```

```ts
interface PivotOptions {
    readonly index: ReadonlyArray<string>;
    readonly columns: string;
    readonly values: string;
    readonly levels: ReadonlyArray<string>;
    readonly fill: Literal;
}
```

```ts
interface UnpivotOptions {
    readonly columns: ReadonlyArray<string>;
    readonly namesTo: string;
    readonly valuesTo: string;
}
```

```ts
interface DropDuplicatesOptions {
    readonly by: ReadonlyArray<string>;
    readonly keep: "first" | "last" | "none";
}
```

```ts
interface DiffOptions {
    readonly key: ReadonlyArray<string>;
    readonly compare: ReadonlyArray<string>;
}
```

```ts
interface ArithmeticOptions {
    readonly mode: "exact-rational";
    readonly inputs: "binary64-exact";
}
```

```ts
type Float64Projection = Float64Extension | {
    readonly _tag: "Select";
    readonly columns: ScopedColumns;
};
```

```ts
type Float64Extension<N extends string = string> = {
    readonly _tag: "Extend";
    readonly bindings: ScopedColumns<number | null | undefined>;
    readonly columns: ScopedColumns<number, N>;
} | {
    readonly _tag: "Invalid";
    readonly message: string;
};
```

```ts
type ColumnNames = ReadonlySet<string> | undefined;
```

```ts
type Columns<P extends ExprPhase = "row"> = ReadonlyArray<readonly [
    name: string,
    expression: Expr<unknown, P>
]>;
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect, Layer } from "effect"
import { Frame } from "@foldy/frame"
import type { Plan, Output } from "@foldy/frame/adapter"

const calls: string[] = []
const log = <E, R>(plan: Plan<E, R>, output: Output) =>
  calls.push(plan._tag + "/" + output._tag)

const traced = Layer.effect(Frame.Executor,
  Frame.Executor.useSync(base => Frame.Executor.of({
    ...base,
    execute: (plan, out) => {
      log(plan, out)
      return base.execute(plan, out)
    },
  })),
).pipe(Layer.provide(Frame.local))

const rows = Frame.fromRows([{ id: 1 }])
const task = Effect.all([Frame.preview(rows, { rows: 1 }), Frame.collect(rows)])
await Effect.runPromise(task.pipe(Effect.provide(traced)))
console.log(JSON.stringify(calls))
```

Результат

```json
["Rows/Preview","Rows/Collect"]
```

## Поведение

Для просмотра плана достаточно `Frame.explain`. План может содержать действующие Effect и Stream. Сериализация такого объекта не даст переносимого запроса.

## См. также

- [Свой адаптер](/foldy/ru/docs/adapters.md)

[`Operation`](/foldy/ru/docs/reference/frame/adapter/Operation.md) · [`Output`](/foldy/ru/docs/reference/frame/adapter/Output.md) · [`Frame.ExecutorService`](/foldy/ru/docs/reference/frame/Frame.ExecutorService.md) · [`Frame.explain`](/foldy/ru/docs/reference/frame/Frame.explain.md) · [`ExternalSource`](/foldy/ru/docs/reference/frame/adapter/ExternalSource.md) · [`Frame.JoinCardinality`](/foldy/ru/docs/reference/frame/Frame.JoinCardinality.md) · [`Address`](/foldy/ru/docs/reference/frame/adapter/Address.md) · [`Literal`](/foldy/ru/docs/reference/frame/adapter/Literal.md) · [`ScopedColumns`](/foldy/ru/docs/reference/frame/adapter/ScopedColumns.md) · [`StoredTable`](/foldy/ru/docs/reference/frame/adapter/StoredTable.md) · [`Frame.ExpiredMaterialization`](/foldy/ru/docs/reference/frame/Frame.ExpiredMaterialization.md) · [`Frame.ExprPhase`](/foldy/ru/docs/reference/frame/Frame.ExprPhase.md) · [`Frame.Expr`](/foldy/ru/docs/reference/frame/Frame.Expr.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/internal/plan.ts#L93)
