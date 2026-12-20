# TTestResult

`@foldy/stats` · type

Поле `statistic` хранит отношение `estimate - nullValue` к `standardError`. Двусторонний интервал строится вокруг оценки. Поле `df` задаёт число степеней свободы для расчёта хвостов.

```ts
import type { TTestResult } from "@foldy/stats"
```

## TypeScript

```ts
interface TTestResult extends TestResult {
    readonly method: "one-sample" | "paired" | "welch" | "pooled";
    readonly alternative: Alternative;
    readonly nullValue: number;
    readonly estimate: number;
    readonly standardError: number;
    readonly df: number;
    readonly confidenceInterval: ConfidenceInterval;
    readonly cohensD: number;
}
```

```ts
statistic: number
pValue: number
n: number
dropped: number
```

- [`TTestResult.n`](/foldy/ru/docs/reference/stats/TTestResult/#member-n) — Число строк, вошедших в расчёт.
- [`TTestResult.dropped`](/foldy/ru/docs/reference/stats/TTestResult/#member-dropped) — Число строк, исключённых из-за пропусков в выбранных столбцах. Строки, отсеянные раньше в самом запросе, сюда не входят.
- [`TTestResult.pValue`](/foldy/ru/docs/reference/stats/TTestResult/#member-pValue) — Вероятность получить столь же или более экстремальный результат по правилу критерия при верной нулевой модели. Сопоставьте её с величиной эффекта и допущениями.
- [`TTestResult.alternative`](/foldy/ru/docs/reference/stats/TTestResult/#member-alternative) — Направление проверки. Заранее решите, какие отклонения будут свидетельствовать против нулевой гипотезы.
- [`TTestResult.nullValue`](/foldy/ru/docs/reference/stats/TTestResult/#member-nullValue) — Значение среднего или разности по нулевой гипотезе. Позволяет проверить порог окупаемости, отличный от нуля.
- [`TTestResult.estimate`](/foldy/ru/docs/reference/stats/TTestResult/#member-estimate) — Среднее выборки, среднее парных разностей `x − y` или разность средних (`true` минус `false`) до вычитания `nullValue`.
- [`TTestResult.method`](/foldy/ru/docs/reference/stats/TTestResult/#member-method) — Показывает схему расчёта для одной выборки, пар или независимых групп. Для групп указывает и предположение о дисперсиях.
- [`TTestResult.standardError`](/foldy/ru/docs/reference/stats/TTestResult/#member-standardError) — Оценка разброса среднего или разности средних при повторных выборках в единицах `estimate`.
- [`TTestResult.statistic`](/foldy/ru/docs/reference/stats/TTestResult/#member-statistic) — Отклонение от `nullValue` в стандартных ошибках с учётом знака. Используется в t-критерии.
- [`TTestResult.df`](/foldy/ru/docs/reference/stats/TTestResult/#member-df) — Число степеней свободы распределения Стьюдента. В методе Уэлча может быть дробным.
- [`TTestResult.confidenceInterval`](/foldy/ru/docs/reference/stats/TTestResult/#member-confidenceInterval) — Интервал для среднего или разности. При двусторонней проверке его центр совпадает с `estimate`. При `less` получим `lower: null`, при `greater` — `upper: null`.
- [`TTestResult.cohensD`](/foldy/ru/docs/reference/stats/TTestResult/#member-cohensD) — Отклонение от нулевой гипотезы в стандартных отклонениях. Разность вычисляется до округления средних, поэтому используйте готовое `cohensD`. Для пар берётся разброс разностей, для независимых групп — объединённое стандартное отклонение даже в критерии Уэлча.

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type TTestResult, type TTestOptions } from "@foldy/stats"

const data = Frame.fromRows([{ x: 1 }, { x: 2 }, { x: 3 }])
const settings: TTestOptions = { nullValue: 2, alternative: "greater" }
const read = data.pipe(
  Stats.tTest({ value: $ => $.x, ...settings }),
  Effect.provide(Frame.local),
)
const result: TTestResult = await Effect.runPromise(read)
console.log(JSON.stringify([result.estimate, result.pValue, result.confidenceInterval.upper]))
```

Результат

```json
[2,0.5,null]
```

## Поведение

В `cohensD` то же отклонение от нулевой гипотезы делится на выборочное стандартное отклонение, отклонение парных разностей или объединённое отклонение независимых групп, в том числе при проверке Уэлча.

## См. также

- [Достаточен ли прирост?](/foldy/ru/docs/mean-tests.md)

[`Stats.tTest`](/foldy/ru/docs/reference/stats/Stats.tTest.md) · [`Stats.pairedTTest`](/foldy/ru/docs/reference/stats/Stats.pairedTTest.md) · [`ConfidenceInterval`](/foldy/ru/docs/reference/stats/ConfidenceInterval.md) · [`TestResult`](/foldy/ru/docs/reference/stats/TestResult.md) · [`Alternative`](/foldy/ru/docs/reference/stats/Alternative.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/means.ts#L16)
