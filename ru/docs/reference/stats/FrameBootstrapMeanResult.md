# FrameBootstrapMeanResult

`@foldy/stats` · type

Результат для фрейма также содержит число разных кластеров среди `n` полных наблюдений. Приводите его вместе с интервалом. За множеством строк может стоять всего несколько независимых единиц.

```ts
import type { FrameBootstrapMeanResult } from "@foldy/stats"
```

## TypeScript

```ts
interface FrameBootstrapMeanResult extends BootstrapMeanResult, SampleSize {
    readonly clusters: number;
}
```

```ts
mean: number
lower: number
upper: number
n: number
dropped: number
```

- [`FrameBootstrapMeanResult.n`](/foldy/ru/docs/reference/stats/FrameBootstrapMeanResult/#member-n) — Число строк, вошедших в расчёт.
- [`FrameBootstrapMeanResult.dropped`](/foldy/ru/docs/reference/stats/FrameBootstrapMeanResult/#member-dropped) — Число строк, исключённых из-за пропусков в выбранных столбцах. Строки, отсеянные раньше в самом запросе, сюда не входят.
- [`FrameBootstrapMeanResult.mean`](/foldy/ru/docs/reference/stats/FrameBootstrapMeanResult/#member-mean) — Среднее арифметическое по исходной выборке. Все оставшиеся строки имеют одинаковый вес.
- [`FrameBootstrapMeanResult.lower`](/foldy/ru/docs/reference/stats/FrameBootstrapMeanResult/#member-lower) — Нижний процентиль средних по повторным выборкам. Строки каждого выбранного кластера попадают в выборку вместе.
- [`FrameBootstrapMeanResult.upper`](/foldy/ru/docs/reference/stats/FrameBootstrapMeanResult/#member-upper) — Верхний процентиль тех же средних. Сохраните начальное значение генератора и порядок строк для воспроизведения обеих границ.
- [`FrameBootstrapMeanResult.clusters`](/foldy/ru/docs/reference/stats/FrameBootstrapMeanResult/#member-clusters) — Число различных ключей кластеров после отбора. Столько кластеров по умолчанию извлекают с возвращением для каждой повторной выборки.

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import {
  Stats, type FrameBootstrapMeanResult, type FrameBootstrapMeanOptions, type Category,
} from "@foldy/stats"

const data = Frame.fromRows<{ a: Category, x: number }>([
  { a: true, x: 1 }, { a: true, x: 3 }, { a: false, x: 5 },
])
const options: FrameBootstrapMeanOptions<Frame.Row<typeof data>> = {
  value: $ => $.x, clusterBy: $ => $.a,
  resamples: 100, random: { seed: 3 },
}
const read = data.pipe(
  Stats.bootstrapMean(options),
  Effect.provide(Frame.local),
)
const result: FrameBootstrapMeanResult = await Effect.runPromise(read)
console.log(JSON.stringify(result))
```

Результат

```json
{"mean":3,"lower":2,"upper":5,"n":3,"dropped":0,"clusters":2}
```

## См. также

- [Гистограммы, бутстреп и PCA](/foldy/ru/docs/resampling.md)

[`Stats.bootstrapMean`](/foldy/ru/docs/reference/stats/Stats.bootstrapMean.md) · [`BootstrapMeanResult`](/foldy/ru/docs/reference/stats/BootstrapMeanResult.md) · [`SampleSize`](/foldy/ru/docs/reference/stats/SampleSize.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/bootstrap.ts#L40)
