# Description

`@foldy/stats` · type

Числовая сводка. `iqr` равен разности третьего и первого квартилей. `mad` — медиана абсолютных отклонений от медианы без пересчёта масштаба. `standardError` равна стандартному отклонению, делённому на √n.

```ts
import type { Description } from "@foldy/stats"
```

## TypeScript

```ts
interface Description extends SampleSize {
    readonly mean: number;
    readonly variance: number | null;
    readonly stdDev: number | null;
    readonly standardError: number | null;
    readonly min: number;
    readonly q1: number;
    readonly median: number;
    readonly q3: number;
    readonly max: number;
    readonly iqr: number;
    readonly mad: number;
    readonly skewness: number | null;
    readonly excessKurtosis: number | null;
}
```

```ts
n: number
dropped: number
```

- [`Description.n`](/foldy/ru/docs/reference/stats/Description/#member-n) — Число строк, вошедших в расчёт.
- [`Description.dropped`](/foldy/ru/docs/reference/stats/Description/#member-dropped) — Число строк, исключённых из-за пропусков в выбранных столбцах. Строки, отсеянные раньше в самом запросе, сюда не входят.
- [`Description.mean`](/foldy/ru/docs/reference/stats/Description/#member-mean) — Среднее арифметическое по исходной выборке. Все оставшиеся строки имеют одинаковый вес.
- [`Description.min`](/foldy/ru/docs/reference/stats/Description/#member-min) — Наименьшее из учтённых значений.
- [`Description.q1`](/foldy/ru/docs/reference/stats/Description/#member-q1) — 25-й процентиль. Foldy интерполирует значение на позиции `0,25 × (n − 1)` в упорядоченной выборке с нумерацией от нуля.
- [`Description.median`](/foldy/ru/docs/reference/stats/Description/#member-median) — Середина упорядоченной выборки. При чётном числе наблюдений берётся среднее двух центральных значений.
- [`Description.q3`](/foldy/ru/docs/reference/stats/Description/#member-q3) — 75-й процентиль с той же интерполяцией, что и у `q1`.
- [`Description.max`](/foldy/ru/docs/reference/stats/Description/#member-max) — Максимальное значение. Сравнение с `q3` помогает заметить длинный правый хвост.
- [`Description.iqr`](/foldy/ru/docs/reference/stats/Description/#member-iqr) — Межквартильный размах, `q3 − q1`. Показывает ширину интервала, занятого центральной половиной выборки.
- [`Description.mad`](/foldy/ru/docs/reference/stats/Description/#member-mad) — Медиана абсолютных отклонений от медианы. Множитель для согласования с нормальным распределением не применяется.
- [`Description.variance`](/foldy/ru/docs/reference/stats/Description/#member-variance) — Сумма квадратов отклонений от среднего, делённая на `n − ddof`. Размерность исходной величины в квадрате. При `n ≤ ddof` равна `null`.
- [`Description.stdDev`](/foldy/ru/docs/reference/stats/Description/#member-stdDev) — Стандартное отклонение отдельных наблюдений в исходных единицах. При `n ≤ ddof` равно `null`.
- [`Description.standardError`](/foldy/ru/docs/reference/stats/Description/#member-standardError) — `stdDev / √n` или `null` без оценки разброса. Оценивает неопределённость среднего для независимых наблюдений. При повторных измерениях одного объекта может быть занижена.
- [`Description.skewness`](/foldy/ru/docs/reference/stats/Description/#member-skewness) — Скорректированный коэффициент асимметрии Фишера — Пирсона. Положительное значение указывает на более длинный правый хвост. При числе наблюдений меньше трёх или нулевом разбросе равен `null`.
- [`Description.excessKurtosis`](/foldy/ru/docs/reference/stats/Description/#member-excessKurtosis) — Эксцесс по Фишеру с поправкой на смещение. Для нормального распределения ориентир равен нулю. При числе наблюдений меньше четырёх или нулевом разбросе равен `null`.

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type Description, type DescribeOptions } from "@foldy/stats"

const data = Frame.fromRows([{ x: 1 }, { x: null }, { x: 5 }])
const settings: DescribeOptions = { ddof: 1 }
const read = data.pipe(
  Stats.describe({ value: $ => $.x, ...settings }),
  Effect.provide(Frame.local),
)
const result: Description = await Effect.runPromise(read)
console.log(JSON.stringify({ n: result.n, mean: result.mean, variance: result.variance }))
```

Результат

```json
{"n":2,"mean":3,"variance":8}
```

## Поведение

Для скорректированной асимметрии нужно минимум три наблюдения, для скорректированного эксцесса — четыре. При нулевом разбросе оба поля равны `null`.

## См. также

- [Описать выборку с пропусками](/foldy/ru/docs/describe-sample.md)

[`Stats.describe`](/foldy/ru/docs/reference/stats/Stats.describe.md) · [`DescribeOptions`](/foldy/ru/docs/reference/stats/DescribeOptions.md) · [`SampleSize`](/foldy/ru/docs/reference/stats/SampleSize.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/descriptive.ts#L7)
