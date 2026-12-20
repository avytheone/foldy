# NamedPca

`@foldy/stats` · type

Обученная PCA с идентичностью объявления, сохранёнными масштабами обучения и привязанным методом `project` для объявленных осей.

```ts
import type { NamedPca } from "@foldy/stats"
```

## TypeScript

```ts
type NamedPca<I extends string, V extends number, X extends object, C extends string, K extends string> = PcaFit<X, C, K> & Named<I, V> & {
    readonly project: Apply<X, K>;
};
```

```ts
axes: Readonly<Record<K, PcaAxis<C>>>
spectrum: readonly number[]
```

- [`NamedPca.axes`](/foldy/ru/docs/reference/stats/NamedPca/#member-axes) — Запрошенные компоненты по убыванию собственных значений. Доступны по именам из объявления.
- [`NamedPca.spectrum`](/foldy/ru/docs/reference/stats/NamedPca/#member-spectrum) — Все собственные значения корреляционной матрицы по убыванию. Доля полной дисперсии вдоль оси равна её собственному значению, делённому на сумму всего спектра.
- [`NamedPca.project`](/foldy/ru/docs/reference/stats/NamedPca/#member-project) — Вычисляет координаты по центрам, масштабам и нагрузкам из обучения. Результат — ленивый фрейм. Имена новых столбцов должны быть свободны во входных строках.

### Типы из сигнатуры

```ts
type Named<I extends string, V extends number> = {
    readonly [owner]: Identity<I, V>;
};
```

```ts
type Apply<X extends object, N extends string> = <B extends X, E, R>(frame: Input<B, E, R, N>) => Output<B, E, R, N>;
```

```ts
type Input<B extends object, E, R, N extends string> = Frame<B, E, R> & Fresh<B, N>;
```

```ts
type Output<B extends object, E, R, N extends string> = Frame<Scored<B, N>, E, R>;
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type PcaModel, type NamedPca } from "@foldy/stats"

type X = { readonly x: number, readonly y: number }
type Order = { readonly id: number }
const size: PcaModel<"lab/Size", 1, X, Order, "x" | "y", "pc1"> =
  Stats.Pca("lab/Size", {
    version: 1, requires: { x: Schema.Number, y: Schema.Number },
    trainOnly: { id: Schema.Number }, rowOrder: ["id"], axes: ["pc1"],
    columns: $ => ({ x: $.x, y: $.y }),
  })
const rows = Frame.fromRows([
  { id: 1, x: 1, y: 3 }, { id: 2, x: 2, y: 5 }, { id: 3, x: 3, y: 7 },
])
const read = size.fit(rows).pipe(Effect.provide(Frame.local))
const model: NamedPca<"lab/Size", 1, X, "x" | "y", "pc1"> =
  await Effect.runPromise(read)
const next = Frame.fromRows([{ x: 2, y: 5 }])
const current = await Effect.runPromise(size.project(next).pipe(
  Effect.provideService(size.Current, model),
))
const [a, b] = await Effect.runPromise(Effect.all([
  Frame.collect(model.project(next)), Frame.collect(current),
]).pipe(Effect.provide(Frame.local)))
console.log(JSON.stringify([model.axes.pc1.eigenvalue.toFixed(2), a[0]!.pc1, b[0]!.pc1]))
```

Результат

```json
["2.00",0,0]
```

## Поведение

Вызовите `model.project(data)` у готовой модели для ленивого фрейма со всеми объявленными осями или предоставьте `Model.Current` и выполните `yield* Model.project(data)` у класса. Новым строкам нужны только признаки. Для подмножества осей или новой привязки признаков используйте `Stats.project`.

Применение модели сохраняет входные строки, их ошибки и сервисы. Пустой вход даёт пустой результат. Во время выполнения каждый используемый признак и результат должны быть конечными. Пропуски могут дать `Frame.DataViolation`. Для новых столбцов нужны свободные имена, иначе возможна `Frame.InvalidPlan` или конфликт при исполнении. Перед запуском на Polars проверьте источник и выражения через `Frame.check`.

## См. также

- [Статистические модели](/foldy/ru/docs/statistical-models.md)

[`Stats.Pca`](/foldy/ru/docs/reference/stats/Stats.Pca-model.md) · [`PcaFit`](/foldy/ru/docs/reference/stats/PcaFit.md) · [`Stats.project`](/foldy/ru/docs/reference/stats/Stats.project.md) · [`Identity`](/foldy/ru/docs/reference/stats/adapter/Identity.md) · [`Frame`](/foldy/ru/docs/reference/frame/Frame.md) · [`Fresh`](/foldy/ru/docs/reference/stats/adapter/Fresh.md) · [`Scored`](/foldy/ru/docs/reference/stats/Scored.md) · [`PcaAxis`](/foldy/ru/docs/reference/stats/PcaAxis.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/models.ts#L148)
