# AutocorrelationOptions

`@foldy/stats` · type

Поле `lags` задаёт последний лаг отчёта. Шаг `step` положителен и конечен, по умолчанию 1. Для учёта параметров модели вычитается целое неотрицательное `modelDf`, по умолчанию 0. Допускается только `missing: "fail"`.

```ts
import type { AutocorrelationOptions } from "@foldy/stats"
```

## TypeScript

```ts
interface AutocorrelationOptions {
    readonly lags: number;
    readonly modelDf?: number;
    readonly step?: number;
    readonly missing?: "fail";
}
```

- [`AutocorrelationOptions.lags`](/foldy/ru/docs/reference/stats/AutocorrelationOptions/#member-lags) — Наибольший лаг в отчёте. Положительное безопасное целое меньше числа наблюдений.
- [`AutocorrelationOptions.modelDf`](/foldy/ru/docs/reference/stats/AutocorrelationOptions/#member-modelDf) — Неотрицательное безопасное целое. На каждом лаге в критерии Льюнга — Бокса остаётся `lag - modelDf` степеней свободы. При нуле или отрицательном результате `pValue` равен `null`. По умолчанию `0`.
- [`AutocorrelationOptions.step`](/foldy/ru/docs/reference/stats/AutocorrelationOptions/#member-step) — Конечное положительное расстояние между соседними числовыми ключами времени. По умолчанию `1`.
- [`AutocorrelationOptions.missing`](/foldy/ru/docs/reference/stats/AutocorrelationOptions/#member-missing) — Поддерживается только `fail`. Если исключить пропуск, расстояние между измерениями изменится. По умолчанию `"fail"`.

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

[`Stats.autocorrelation`](/foldy/ru/docs/reference/stats/Stats.autocorrelation.md) · [`LagDiagnostic`](/foldy/ru/docs/reference/stats/LagDiagnostic.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/diagnostics.ts#L51)
