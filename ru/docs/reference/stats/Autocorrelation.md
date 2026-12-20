# Autocorrelation

`@foldy/stats` · type

Первый элемент `lags` описывает лаг 1, то есть один `step` в единицах исходного времени. Нулевой лаг опущен. При успешном расчёте исключённых наблюдений нет.

```ts
import type { Autocorrelation } from "@foldy/stats"
```

## TypeScript

```ts
interface Autocorrelation extends SampleSize {
    readonly step: number;
    readonly lags: readonly LagDiagnostic[];
}
```

```ts
n: number
dropped: number
```

- [`Autocorrelation.n`](/foldy/ru/docs/reference/stats/Autocorrelation/#member-n) — Длина упорядоченного ряда.
- [`Autocorrelation.dropped`](/foldy/ru/docs/reference/stats/Autocorrelation/#member-dropped) — При успехе всегда ноль. Пропущенный ключ или значение приводит к ошибке, поскольку удаление периода изменит смысл лага.
- [`Autocorrelation.step`](/foldy/ru/docs/reference/stats/Autocorrelation/#member-step) — Расстояние между соседями в единицах времени. При лаге k сравниваются наблюдения на расстоянии `k × step`.
- [`Autocorrelation.lags`](/foldy/ru/docs/reference/stats/Autocorrelation/#member-lags) — По одной записи `LagDiagnostic` для каждого положительного лага в порядке возрастания. По индексу ноль находится лаг один.

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import {
  Stats, type Autocorrelation, type AutocorrelationOptions, type LagDiagnostic,
} from "@foldy/stats"

const data = Frame.fromRows([{ t: 1, y: 1 }, { t: 3, y: 3 }, { t: 2, y: 2 }])
const settings: AutocorrelationOptions = { lags: 1, modelDf: 1 }
const read = data.pipe(
  Stats.autocorrelation({ time: $ => $.t, value: $ => $.y, ...settings }),
  Effect.provide(Frame.local),
)
const result: Autocorrelation = await Effect.runPromise(read)
console.log(JSON.stringify(result.lags.map((d: LagDiagnostic) => [d.lag, d.acf, d.pValue])))
```

Результат

```json
[[1,0,null]]
```

## См. также

- [Какая неделя изменила прогноз?](/foldy/ru/docs/diagnostics.md)

[`Stats.autocorrelation`](/foldy/ru/docs/reference/stats/Stats.autocorrelation.md) · [`LagDiagnostic`](/foldy/ru/docs/reference/stats/LagDiagnostic.md) · [`SampleSize`](/foldy/ru/docs/reference/stats/SampleSize.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/diagnostics.ts#L70)
