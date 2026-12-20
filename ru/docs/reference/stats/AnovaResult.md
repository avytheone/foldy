# AnovaResult

`@foldy/stats` · type

В `groups` находятся средние и размеры групп. F-статистика равна отношению межгруппового среднего квадрата к внутригрупповому. Поле `etaSquared` показывает долю межгрупповой суммы квадратов в общей.

```ts
import type { AnovaResult } from "@foldy/stats"
```

## TypeScript

```ts
interface AnovaResult extends TestResult {
    readonly dfBetween: number;
    readonly dfWithin: number;
    readonly sumSquaresBetween: number;
    readonly sumSquaresWithin: number;
    readonly etaSquared: number;
    readonly groups: ReadonlyArray<{
        readonly label: Category;
        readonly n: number;
        readonly mean: number;
    }>;
}
```

```ts
statistic: number
pValue: number
n: number
dropped: number
```

- [`AnovaResult.n`](/foldy/ru/docs/reference/stats/AnovaResult/#member-n) — Число строк, вошедших в расчёт.
- [`AnovaResult.dropped`](/foldy/ru/docs/reference/stats/AnovaResult/#member-dropped) — Число строк, исключённых из-за пропусков в выбранных столбцах. Строки, отсеянные раньше в самом запросе, сюда не входят.
- [`AnovaResult.pValue`](/foldy/ru/docs/reference/stats/AnovaResult/#member-pValue) — Вероятность получить столь же или более экстремальный результат по правилу критерия при верной нулевой модели. Сопоставьте её с величиной эффекта и допущениями.
- [`AnovaResult.groups`](/foldy/ru/docs/reference/stats/AnovaResult/#member-groups) — Метка группы, число учтённых наблюдений и среднее в порядке первого появления групп.
- [`AnovaResult.sumSquaresBetween`](/foldy/ru/docs/reference/stats/AnovaResult/#member-sumSquaresBetween) — Сумма квадратов отклонений групповых средних от общего среднего с весами по размеру групп.
- [`AnovaResult.sumSquaresWithin`](/foldy/ru/docs/reference/stats/AnovaResult/#member-sumSquaresWithin) — Сумма квадратов отклонений каждого наблюдения от среднего своей группы.
- [`AnovaResult.dfBetween`](/foldy/ru/docs/reference/stats/AnovaResult/#member-dfBetween) — Число групп минус единица. Степени свободы числителя F-критерия.
- [`AnovaResult.dfWithin`](/foldy/ru/docs/reference/stats/AnovaResult/#member-dfWithin) — `n` минус число групп. Степени свободы знаменателя.
- [`AnovaResult.statistic`](/foldy/ru/docs/reference/stats/AnovaResult/#member-statistic) — Отношение межгруппового среднего квадрата к внутригрупповому. Общий тест сам по себе не указывает, какие именно группы различаются.
- [`AnovaResult.etaSquared`](/foldy/ru/docs/reference/stats/AnovaResult/#member-etaSquared) — Межгрупповая сумма квадратов, делённая на полную. Показывает долю наблюдаемого разброса, связанную с группировкой.

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type AnovaResult } from "@foldy/stats"

const data = Frame.fromRows([
  { flag: true, x: 4 }, { flag: true, x: 6 },
  { flag: false, x: 1 }, { flag: false, x: 3 },
])
const read = data.pipe(
  Stats.anova({ value: $ => $.x, group: $ => $.flag }),
  Effect.provide(Frame.local),
)
const result: AnovaResult = await Effect.runPromise(read)
console.log(JSON.stringify([result.dfBetween, result.dfWithin]))
```

Результат

```json
[1,2]
```

## См. также

- [Сравнение плейлистов](/foldy/ru/docs/groups-and-ranks.md)

[`Stats.anova`](/foldy/ru/docs/reference/stats/Stats.anova.md) · [`TestResult`](/foldy/ru/docs/reference/stats/TestResult.md) · [`Category`](/foldy/ru/docs/reference/stats/Category.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/groups.ts#L7)
