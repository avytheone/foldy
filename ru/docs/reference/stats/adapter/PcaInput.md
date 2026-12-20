# PcaInput

`@foldy/stats/adapter` · type

Параметры PCA с поддержкой полей. Для столбцов можно задать словарь полей, для порядка — оптики с подходящими именами. Обученные признаки и оси сохраняют собственные имена.

```ts
import type { PcaInput } from "@foldy/stats/adapter"
```

## TypeScript

```ts
type PcaInput<A extends object, C extends string, K extends string> = WithFields<PcaOptions<A, C, K>>;
```

```ts
columns: ((fields: Fields<A>) => Readonly<Record<C, Expr<number>>>) | { readonly [K in keyof Readonly<Record<C, Expr<number>>>]: Reader<(fields: Fields<A>) => Readonly<Record<C, Expr<number>>>[K]>; }
rowOrder: readonly [Extract<{ [K in keyof A]-?: A[K] extends Ordered ? K : never; }[keyof A], string> | (FieldReader<(fields: Fields<A>) => Frame.Expr<unknown>> & {
    readonly name: Extract<{ [K in keyof A]-?: A[K] extends Ordered ? K : never; }[keyof A], string>;
}), ...(Extract<{ [K in keyof A]-?: A[K] extends Ordered ? K : never; }[keyof A], string> | (FieldReader<(fields: Fields<A>) => Frame.Expr<unknown>> & {
    readonly name: Extract<{ [K in keyof A]-?: A[K] extends Ordered ? K : never; }[keyof A], string>;
}))[]]
scale?: { readonly method: "z-score"; readonly ddof: number; }
axes: readonly [K, ...K[]]
orient?: { readonly rule: "first-significant-loading"; readonly tolerance: number; }
onConstant?: "reject"
maxRows?: number
```

- [`PcaInput.columns`](/foldy/ru/docs/reference/stats/adapter/PcaInput/#member-columns) — Выберите именованные конечные числовые признаки для всех строк обучения.
- [`PcaInput.rowOrder`](/foldy/ru/docs/reference/stats/adapter/PcaInput/#member-rowOrder) — Непустой список ключей, однозначно задающий порядок обучающих строк.
- [`PcaInput.scale`](/foldy/ru/docs/reference/stats/adapter/PcaInput/#member-scale) — Центрирует и масштабирует каждый признак до разложения. По умолчанию `{"method":"z-score","ddof":1}`.
- [`PcaInput.axes`](/foldy/ru/docs/reference/stats/adapter/PcaInput/#member-axes) — Задайте разные имена компонентам в порядке убывания дисперсии.
- [`PcaInput.orient`](/foldy/ru/docs/reference/stats/adapter/PcaInput/#member-orient) — В порядке признаков выбирается первая нагрузка с модулем строго больше `tolerance`. Знак оси делает её положительной. Порог лежит в [0, 1). Если подходящей нагрузки нет, возникает `InvalidArgument`. По умолчанию `{"rule":"first-significant-loading","tolerance":1e-8}`.
- [`PcaInput.onConstant`](/foldy/ru/docs/reference/stats/adapter/PcaInput/#member-onConstant) — Постоянный признак нельзя стандартизировать. Единственная поддерживаемая политика отклоняет его. По умолчанию `"reject"`.
- [`PcaInput.maxRows`](/foldy/ru/docs/reference/stats/adapter/PcaInput/#member-maxRows) — Неотрицательное безопасное целое. Без лимита сбор может занять всю доступную память. Лишняя строка даёт `Frame.OutputLimitExceeded` без частичного результата.

### Типы из сигнатуры

```ts
type Ordered = string | number | bigint | boolean;
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type PcaOptions, type PcaFit, type PcaAxis } from "@foldy/stats"
import type { PcaInput } from "@foldy/stats/adapter"

const rows = Frame.fromRows([
  { id: 1, x: 1, y: 3 }, { id: 2, x: 2, y: 5 }, { id: 3, x: 3, y: 7 },
])
type Row = Frame.Row<typeof rows>
type Feature = "a" | "b"
const byName: PcaOptions<Row, Feature, "pc1"> = {
  columns: $ => ({ a: $.x, b: $.y }), rowOrder: ["id"], axes: ["pc1"],
}
const train = (options: PcaInput<Row, Feature, "pc1">) =>
  Stats.pca(rows, options).pipe(Effect.provide(Frame.local))
const fit: PcaFit<Row, Feature, "pc1"> = await Effect.runPromise(train(byName))
const axis: PcaAxis<Feature> = fit.axes.pc1
console.log(JSON.stringify(axis.eigenvalue.toFixed(2)))
```

Результат

```json
"2.00"
```

## См. также

- [Гистограммы, бутстреп и PCA](/foldy/ru/docs/resampling.md)

[`Stats.pca`](/foldy/ru/docs/reference/stats/Stats.pca.md) · [`PcaOptions`](/foldy/ru/docs/reference/stats/PcaOptions.md) · [`WithFields`](/foldy/ru/docs/reference/stats/WithFields.md) · [`Frame.Fields`](/foldy/ru/docs/reference/frame/Frame.Fields.md) · [`Frame.Expr`](/foldy/ru/docs/reference/frame/Frame.Expr.md) · [`Frame`](/foldy/ru/docs/reference/frame/Frame.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/pca.ts#L28)
