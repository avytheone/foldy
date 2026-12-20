# PcaFit

`@foldy/stats` · type

Поле `spectrum` содержит весь спектр собственных значений, `axes` — запрошенные именованные компоненты. Модель сохраняет преобразования признаков для применения центров и масштабов обучения к новым строкам.

```ts
import type { PcaFit } from "@foldy/stats"
```

## TypeScript

```ts
interface PcaFit<in out A extends object, C extends string, K extends string> {
    readonly axes: Readonly<Record<K, PcaAxis<C>>>;
    readonly spectrum: ReadonlyArray<number>;
    readonly [modelInput]?: (row: A) => A;
    readonly [model]: {
        readonly expressions: ScopedColumns<number, C>;
        readonly features: ReadonlyArray<Feature<C>>;
    };
}
```

- [`PcaFit.axes`](/foldy/ru/docs/reference/stats/PcaFit/#member-axes) — Запрошенные компоненты по убыванию собственных значений. Доступны по именам из объявления.
- [`PcaFit.spectrum`](/foldy/ru/docs/reference/stats/PcaFit/#member-spectrum) — Все собственные значения корреляционной матрицы по убыванию. Доля полной дисперсии вдоль оси равна её собственному значению, делённому на сумму всего спектра.

### Типы из сигнатуры

```ts
interface Feature<C extends string> {
    readonly name: C;
    readonly unit: number;
    readonly origin: number;
    readonly offset: number;
    readonly deviation: number;
}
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

[`Stats.pca`](/foldy/ru/docs/reference/stats/Stats.pca.md) · [`PcaAxis`](/foldy/ru/docs/reference/stats/PcaAxis.md) · [`Stats.project`](/foldy/ru/docs/reference/stats/Stats.project.md) · [`ScopedColumns`](/foldy/ru/docs/reference/frame/adapter/ScopedColumns.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/pca.ts#L46)
