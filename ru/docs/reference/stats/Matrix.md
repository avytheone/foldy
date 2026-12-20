# Matrix

`@foldy/stats` · type

Квадратная матрица с именами `K` по обеим осям. Порядок задаёт `columns`, ячейку типа `V` даёт `values[a][b]`. Поля `n` и `dropped` описывают общую выборку.

```ts
import type { Matrix } from "@foldy/stats"
```

## TypeScript

```ts
interface Matrix<K extends string, V> extends SampleSize {
    readonly columns: readonly K[];
    readonly values: Readonly<Record<K, Readonly<Record<K, V>>>>;
}
```

```ts
n: number
dropped: number
```

- [`Matrix.n`](/foldy/ru/docs/reference/stats/Matrix/#member-n) — Число строк, вошедших в расчёт.
- [`Matrix.dropped`](/foldy/ru/docs/reference/stats/Matrix/#member-dropped) — Число строк, исключённых из-за пропусков в выбранных столбцах. Строки, отсеянные раньше в самом запросе, сюда не входят.
- [`Matrix.columns`](/foldy/ru/docs/reference/stats/Matrix/#member-columns) — Имена в порядке обхода обеих осей. Для всех ячеек используются одни и те же полные строки.
- [`Matrix.values`](/foldy/ru/docs/reference/stats/Matrix/#member-values) — Симметричная матрица с доступом по именам столбцов через `values[x][y]`. Для постоянного столбца корреляция может быть равна `null`.

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type Matrix, type CorrelationMatrixOptions } from "@foldy/stats"

const data = Frame.fromRows([{ x: 1, y: 6 }, { x: 2, y: 4 }, { x: 3, y: 2 }])
const options: CorrelationMatrixOptions<Frame.Row<typeof data>, "a" | "b"> = {
  columns: $ => ({ a: $.x, b: $.y }),
}
const read = data.pipe(
  Stats.correlationMatrix(options),
  Effect.provide(Frame.local),
)
const result: Matrix<"a" | "b", number | null> = await Effect.runPromise(read)
console.log(JSON.stringify(result.values.a.b))
```

Результат

```json
-1
```

## См. также

- [Прослушивания и продажи](/foldy/ru/docs/correlation.md)

[`Stats.correlationMatrix`](/foldy/ru/docs/reference/stats/Stats.correlationMatrix.md) · [`Stats.covarianceMatrix`](/foldy/ru/docs/reference/stats/Stats.covarianceMatrix.md) · [`SampleSize`](/foldy/ru/docs/reference/stats/SampleSize.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/correlation.ts#L119)
