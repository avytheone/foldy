# PcaAxis

`@foldy/stats` · type

Поле `loadings` сопоставляет именам признаков веса одной стандартизированной компоненты. Для доли объяснённой дисперсии разделите `eigenvalue` на сумму всего спектра. При близких собственных значениях отдельные направления могут быть неустойчивыми.

```ts
import type { PcaAxis } from "@foldy/stats"
```

## TypeScript

```ts
interface PcaAxis<C extends string> {
    readonly eigenvalue: number;
    readonly loadings: Readonly<Record<C, number>>;
}
```

- [`PcaAxis.eigenvalue`](/foldy/ru/docs/reference/stats/PcaAxis/#member-eigenvalue) — Дисперсия вдоль компоненты в пространстве стандартизованных признаков.
- [`PcaAxis.loadings`](/foldy/ru/docs/reference/stats/PcaAxis/#member-loadings) — Единичный вектор направления с весами по именам признаков. Веса применяются после центрирования и масштабирования по параметрам обучения.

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

[`Stats.pca`](/foldy/ru/docs/reference/stats/Stats.pca.md) · [`PcaFit`](/foldy/ru/docs/reference/stats/PcaFit.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/pca.ts#L30)
