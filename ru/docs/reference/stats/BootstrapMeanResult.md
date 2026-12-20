# BootstrapMeanResult

`@foldy/stats` · type

Среднее исходных строк и две процентильные границы средних по повторным выборкам. При единственном наблюдаемом кластере границы интервала совпадут.

```ts
import type { BootstrapMeanResult } from "@foldy/stats"
```

## TypeScript

```ts
interface BootstrapMeanResult {
    readonly mean: number;
    readonly lower: number;
    readonly upper: number;
}
```

- [`BootstrapMeanResult.mean`](/foldy/ru/docs/reference/stats/BootstrapMeanResult/#member-mean) — Среднее арифметическое по исходной выборке. Все оставшиеся строки имеют одинаковый вес.
- [`BootstrapMeanResult.lower`](/foldy/ru/docs/reference/stats/BootstrapMeanResult/#member-lower) — Нижний процентиль средних по повторным выборкам. Строки каждого выбранного кластера попадают в выборку вместе.
- [`BootstrapMeanResult.upper`](/foldy/ru/docs/reference/stats/BootstrapMeanResult/#member-upper) — Верхний процентиль тех же средних. Сохраните начальное значение генератора и порядок строк для воспроизведения обеих границ.

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Stats, type BootstrapMeanOptions, type BootstrapMeanResult } from "@foldy/stats"

type Row = { a: number, x: number }
const rows: Row[] = [{ a: 1, x: 1 }, { a: 1, x: 3 }, { a: 2, x: 5 }]
const options: BootstrapMeanOptions<Row> = {
  value: row => row.x, clusterBy: row => row.a,
  resamples: 100, random: { seed: 3 },
}
const result: BootstrapMeanResult =
  await Effect.runPromise(Stats.bootstrapMean(rows, options))
console.log(JSON.stringify(result))
```

Результат

```json
{"mean":3,"lower":2,"upper":5}
```

## См. также

- [Гистограммы, бутстреп и PCA](/foldy/ru/docs/resampling.md)

[`Stats.bootstrapMean`](/foldy/ru/docs/reference/stats/Stats.bootstrapMean.md) · [`FrameBootstrapMeanResult`](/foldy/ru/docs/reference/stats/FrameBootstrapMeanResult.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/bootstrap.ts#L44)
