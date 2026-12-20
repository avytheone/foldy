# MannWhitneyResult

`@foldy/stats` · type

Статистика U относится к группе true. Показатель `superiority` равен U, делённому на `nTrue * nFalse`. Это оценка вероятности большего значения в группе true для случайной пары из двух групп, с половинным весом совпадений.

```ts
import type { MannWhitneyResult } from "@foldy/stats"
```

## TypeScript

```ts
interface MannWhitneyResult extends RankResult {
    readonly nTrue: number;
    readonly nFalse: number;
    readonly superiority: number;
}
```

```ts
alternative: Alternative
method: "exact" | "asymptotic"
continuity: boolean
statistic: number
pValue: number
n: number
dropped: number
```

- [`MannWhitneyResult.n`](/foldy/ru/docs/reference/stats/MannWhitneyResult/#member-n) — Число строк, вошедших в расчёт.
- [`MannWhitneyResult.dropped`](/foldy/ru/docs/reference/stats/MannWhitneyResult/#member-dropped) — Число строк, исключённых из-за пропусков в выбранных столбцах. Строки, отсеянные раньше в самом запросе, сюда не входят.
- [`MannWhitneyResult.pValue`](/foldy/ru/docs/reference/stats/MannWhitneyResult/#member-pValue) — При точной двусторонней проверке Foldy удваивает меньшую из двух хвостовых вероятностей и ограничивает результат единицей. В оба хвоста входит наблюдаемое значение U для Манна — Уитни или `positive` для Вилкоксона. При асимптотическом расчёте применяется нормальное приближение.
- [`MannWhitneyResult.alternative`](/foldy/ru/docs/reference/stats/MannWhitneyResult/#member-alternative) — Направление проверки. Заранее решите, какие отклонения будут свидетельствовать против нулевой гипотезы.
- [`MannWhitneyResult.method`](/foldy/ru/docs/reference/stats/MannWhitneyResult/#member-method) — Как вычислено p-значение после выбора в режиме `auto`. Точный перебор проводится при данных рангах, приближение учитывает совпадения.
- [`MannWhitneyResult.continuity`](/foldy/ru/docs/reference/stats/MannWhitneyResult/#member-continuity) — Применялась ли поправка на половину единицы при нормальном приближении. При точном расчёте всегда `false`.
- [`MannWhitneyResult.nTrue`](/foldy/ru/docs/reference/stats/MannWhitneyResult/#member-nTrue) — Учтённые наблюдения с `group = true`.
- [`MannWhitneyResult.nFalse`](/foldy/ru/docs/reference/stats/MannWhitneyResult/#member-nFalse) — Учтённые наблюдения с `group = false`.
- [`MannWhitneyResult.statistic`](/foldy/ru/docs/reference/stats/MannWhitneyResult/#member-statistic) — U для группы `true`. Считаются пары из разных групп, в которых значение из `true` больше. Совпадение даёт половину балла.
- [`MannWhitneyResult.superiority`](/foldy/ru/docs/reference/stats/MannWhitneyResult/#member-superiority) — `U / (nTrue × nFalse)`. При значении 0,5 у групп поровну побед в попарных сравнениях.

### Типы из сигнатуры

```ts
interface RankResult extends TestResult {
    readonly alternative: Alternative;
    readonly method: Exclude<RankMethod, "auto">;
    readonly continuity: boolean;
}
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import {
  Stats, type MannWhitneyResult, type RankTestOptions, type RankMethod,
} from "@foldy/stats"

const data = Frame.fromRows([
  { flag: true, x: 4 }, { flag: true, x: 6 },
  { flag: false, x: 1 }, { flag: false, x: 3 },
])
const method: RankMethod = "auto"
const settings: RankTestOptions = { method }
const read = data.pipe(
  Stats.mannWhitney({ value: $ => $.x, group: $ => $.flag, ...settings }),
  Effect.provide(Frame.local),
)
const result: MannWhitneyResult = await Effect.runPromise(read)
console.log(JSON.stringify([result.method, result.superiority]))
```

Результат

```json
["exact",1]
```

## См. также

- [Сравнение плейлистов](/foldy/ru/docs/groups-and-ranks.md)

[`Stats.mannWhitney`](/foldy/ru/docs/reference/stats/Stats.mannWhitney.md) · [`RankMethod`](/foldy/ru/docs/reference/stats/RankMethod.md) · [`TestResult`](/foldy/ru/docs/reference/stats/TestResult.md) · [`Alternative`](/foldy/ru/docs/reference/stats/Alternative.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/ranks.ts#L19)
