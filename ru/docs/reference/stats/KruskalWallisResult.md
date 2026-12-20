# KruskalWallisResult

`@foldy/stats` · type

Статистика H и вероятность её правого хвоста. Поле `df` равно числу наблюдаемых групп минус единица. Для локализации различия нужны заранее выбранные сравнения.

```ts
import type { KruskalWallisResult } from "@foldy/stats"
```

## TypeScript

```ts
interface KruskalWallisResult extends TestResult {
    readonly df: number;
}
```

```ts
statistic: number
pValue: number
n: number
dropped: number
```

- [`KruskalWallisResult.n`](/foldy/ru/docs/reference/stats/KruskalWallisResult/#member-n) — Число строк, вошедших в расчёт.
- [`KruskalWallisResult.dropped`](/foldy/ru/docs/reference/stats/KruskalWallisResult/#member-dropped) — Число строк, исключённых из-за пропусков в выбранных столбцах. Строки, отсеянные раньше в самом запросе, сюда не входят.
- [`KruskalWallisResult.pValue`](/foldy/ru/docs/reference/stats/KruskalWallisResult/#member-pValue) — Вероятность получить столь же или более экстремальный результат по правилу критерия при верной нулевой модели. Сопоставьте её с величиной эффекта и допущениями.
- [`KruskalWallisResult.df`](/foldy/ru/docs/reference/stats/KruskalWallisResult/#member-df) — Число групп минус единица для приближения распределением χ².
- [`KruskalWallisResult.statistic`](/foldy/ru/docs/reference/stats/KruskalWallisResult/#member-statistic) — Статистика H Краскела — Уоллиса по общим рангам с поправкой на совпадения. Для вывода о сдвиге положения нужны сопоставимые формы распределений.

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type KruskalWallisResult } from "@foldy/stats"

const data = Frame.fromRows([
  { flag: true, x: 4 }, { flag: true, x: 6 },
  { flag: false, x: 1 }, { flag: false, x: 3 },
])
const read = data.pipe(
  Stats.kruskalWallis({ value: $ => $.x, group: $ => $.flag }),
  Effect.provide(Frame.local),
)
const result: KruskalWallisResult = await Effect.runPromise(read)
console.log(JSON.stringify([result.df, Number(result.statistic.toFixed(2))]))
```

Результат

```json
[1,2.4]
```

## См. также

- [Сравнение плейлистов](/foldy/ru/docs/groups-and-ranks.md)

[`Stats.kruskalWallis`](/foldy/ru/docs/reference/stats/Stats.kruskalWallis.md) · [`TestResult`](/foldy/ru/docs/reference/stats/TestResult.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/ranks.ts#L30)
