# IndependentTTestResult

`@foldy/stats` · type

Проверьте `nTrue` и `nFalse` после исключений. Знак `estimate` соответствует `meanTrue - meanFalse`. В методе Уэлча число степеней свободы может быть дробным.

```ts
import type { IndependentTTestResult } from "@foldy/stats"
```

## TypeScript

```ts
interface IndependentTTestResult extends TTestResult {
    readonly nTrue: number;
    readonly nFalse: number;
    readonly meanTrue: number;
    readonly meanFalse: number;
}
```

```ts
method: "one-sample" | "paired" | "welch" | "pooled"
alternative: Alternative
nullValue: number
estimate: number
standardError: number
df: number
confidenceInterval: ConfidenceInterval
cohensD: number
statistic: number
pValue: number
n: number
dropped: number
```

- [`IndependentTTestResult.n`](/foldy/ru/docs/reference/stats/IndependentTTestResult/#member-n) — Число строк, вошедших в расчёт.
- [`IndependentTTestResult.dropped`](/foldy/ru/docs/reference/stats/IndependentTTestResult/#member-dropped) — Число строк, исключённых из-за пропусков в выбранных столбцах. Строки, отсеянные раньше в самом запросе, сюда не входят.
- [`IndependentTTestResult.pValue`](/foldy/ru/docs/reference/stats/IndependentTTestResult/#member-pValue) — Вероятность получить столь же или более экстремальный результат по правилу критерия при верной нулевой модели. Сопоставьте её с величиной эффекта и допущениями.
- [`IndependentTTestResult.alternative`](/foldy/ru/docs/reference/stats/IndependentTTestResult/#member-alternative) — Направление проверки. Заранее решите, какие отклонения будут свидетельствовать против нулевой гипотезы.
- [`IndependentTTestResult.nullValue`](/foldy/ru/docs/reference/stats/IndependentTTestResult/#member-nullValue) — Значение среднего или разности по нулевой гипотезе. Позволяет проверить порог окупаемости, отличный от нуля.
- [`IndependentTTestResult.estimate`](/foldy/ru/docs/reference/stats/IndependentTTestResult/#member-estimate) — Среднее выборки, среднее парных разностей `x − y` или разность средних (`true` минус `false`) до вычитания `nullValue`.
- [`IndependentTTestResult.method`](/foldy/ru/docs/reference/stats/IndependentTTestResult/#member-method) — Показывает схему расчёта для одной выборки, пар или независимых групп. Для групп указывает и предположение о дисперсиях.
- [`IndependentTTestResult.standardError`](/foldy/ru/docs/reference/stats/IndependentTTestResult/#member-standardError) — Оценка разброса среднего или разности средних при повторных выборках в единицах `estimate`.
- [`IndependentTTestResult.statistic`](/foldy/ru/docs/reference/stats/IndependentTTestResult/#member-statistic) — Отклонение от `nullValue` в стандартных ошибках с учётом знака. Используется в t-критерии.
- [`IndependentTTestResult.df`](/foldy/ru/docs/reference/stats/IndependentTTestResult/#member-df) — Число степеней свободы распределения Стьюдента. В методе Уэлча может быть дробным.
- [`IndependentTTestResult.confidenceInterval`](/foldy/ru/docs/reference/stats/IndependentTTestResult/#member-confidenceInterval) — Интервал для среднего или разности. При двусторонней проверке его центр совпадает с `estimate`. При `less` получим `lower: null`, при `greater` — `upper: null`.
- [`IndependentTTestResult.cohensD`](/foldy/ru/docs/reference/stats/IndependentTTestResult/#member-cohensD) — Отклонение от нулевой гипотезы в стандартных отклонениях. Разность вычисляется до округления средних, поэтому используйте готовое `cohensD`. Для пар берётся разброс разностей, для независимых групп — объединённое стандартное отклонение даже в критерии Уэлча.
- [`IndependentTTestResult.nTrue`](/foldy/ru/docs/reference/stats/IndependentTTestResult/#member-nTrue) — Учтённые наблюдения с `group = true`.
- [`IndependentTTestResult.nFalse`](/foldy/ru/docs/reference/stats/IndependentTTestResult/#member-nFalse) — Учтённые наблюдения с `group = false`.
- [`IndependentTTestResult.meanTrue`](/foldy/ru/docs/reference/stats/IndependentTTestResult/#member-meanTrue) — Среднее первой группы, из которого вычитается среднее второй.
- [`IndependentTTestResult.meanFalse`](/foldy/ru/docs/reference/stats/IndependentTTestResult/#member-meanFalse) — Среднее группы, вычитаемое из `meanTrue`.

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import {
  Stats, type IndependentTTestResult, type IndependentTTestOptions,
} from "@foldy/stats"

const data = Frame.fromRows([
  { flag: true, x: 4 }, { flag: true, x: 6 },
  { flag: false, x: 1 }, { flag: false, x: 3 },
])
const settings: IndependentTTestOptions = { variance: "welch" }
const read = data.pipe(
  Stats.independentTTest({ value: $ => $.x, group: $ => $.flag, ...settings }),
  Effect.provide(Frame.local),
)
const result: IndependentTTestResult = await Effect.runPromise(read)
console.log(JSON.stringify([result.method, result.estimate]))
```

Результат

```json
["welch",3]
```

## См. также

- [Достаточен ли прирост?](/foldy/ru/docs/mean-tests.md)

[`Stats.independentTTest`](/foldy/ru/docs/reference/stats/Stats.independentTTest.md) · [`TTestResult`](/foldy/ru/docs/reference/stats/TTestResult.md) · [`Alternative`](/foldy/ru/docs/reference/stats/Alternative.md) · [`ConfidenceInterval`](/foldy/ru/docs/reference/stats/ConfidenceInterval.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/means.ts#L73)
