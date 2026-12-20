# LagDiagnostic

`@foldy/stats` · type

У `acf` общий знаменатель для всех лагов. Поле `pacf` учитывает промежуточные лаги через уравнения Юла — Уокера. Статистика `ljungBox` охватывает все лаги до текущего включительно. При `lag - modelDf` не больше нуля её p-значение равно `null`.

```ts
import type { LagDiagnostic } from "@foldy/stats"
```

## TypeScript

```ts
interface LagDiagnostic {
    readonly lag: number;
    readonly acf: number;
    readonly pacf: number;
    readonly ljungBox: number;
    readonly df: number;
    readonly pValue: number | null;
}
```

- [`LagDiagnostic.lag`](/foldy/ru/docs/reference/stats/LagDiagnostic/#member-lag) — Расстояние в шагах ряда, начиная с единицы.
- [`LagDiagnostic.acf`](/foldy/ru/docs/reference/stats/LagDiagnostic/#member-acf) — Сумма произведений центрированных наблюдений со сдвигом, делённая на полную сумму квадратов отклонений.
- [`LagDiagnostic.pacf`](/foldy/ru/docs/reference/stats/LagDiagnostic/#member-pacf) — Частная автокорреляция с учётом промежуточных лагов. Вычисляется по рекурсии Левинсона — Дарбина.
- [`LagDiagnostic.ljungBox`](/foldy/ru/docs/reference/stats/LagDiagnostic/#member-ljungBox) — Накопленная статистика Q Льюнга — Бокса по лагам с первого по текущий. Большое значение может объясняться более ранним лагом.
- [`LagDiagnostic.df`](/foldy/ru/docs/reference/stats/LagDiagnostic/#member-df) — `lag − modelDf`, число степеней свободы для сравнения с распределением χ².
- [`LagDiagnostic.pValue`](/foldy/ru/docs/reference/stats/LagDiagnostic/#member-pValue) — Приближённая вероятность в правом хвосте для Q. При нулевом или отрицательном числе степеней свободы равна `null`.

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

[`Stats.autocorrelation`](/foldy/ru/docs/reference/stats/Stats.autocorrelation.md) · [`AutocorrelationOptions`](/foldy/ru/docs/reference/stats/AutocorrelationOptions.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/diagnostics.ts#L61)
