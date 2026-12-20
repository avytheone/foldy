# WaldResult

`@foldy/stats` · type

Поле `df` считает ограничения. Для МНК возвращается F-статистика с остаточными степенями свободы в знаменателе. Для GLM — статистика χ² и `null` в `dfResidual`.

```ts
import type { WaldResult } from "@foldy/stats"
```

## TypeScript

```ts
interface WaldResult {
    readonly reference: "F" | "chi-square";
    readonly statistic: number;
    readonly df: number;
    readonly dfResidual: number | null;
    readonly pValue: number;
}
```

- [`WaldResult.pValue`](/foldy/ru/docs/reference/stats/WaldResult/#member-pValue) — Вероятность получить столь же или более экстремальный результат по правилу критерия при верной нулевой модели. Сопоставьте её с величиной эффекта и допущениями.
- [`WaldResult.df`](/foldy/ru/docs/reference/stats/WaldResult/#member-df) — Число независимых ограничений в общей проверке.
- [`WaldResult.dfResidual`](/foldy/ru/docs/reference/stats/WaldResult/#member-dfResidual) — Число степеней свободы знаменателя для F. Для χ² равно `null`.
- [`WaldResult.reference`](/foldy/ru/docs/reference/stats/WaldResult/#member-reference) — Распределение F для гауссовской линейной модели и χ² для обобщённой линейной модели.
- [`WaldResult.statistic`](/foldy/ru/docs/reference/stats/WaldResult/#member-statistic) — Квадратичная мера отклонения ограничений от заданных значений с учётом их общей ковариации. Для сравнения с F она делится на `df`.

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type Constraint, type WaldResult } from "@foldy/stats"

const data = Frame.fromRows([
  { x: 1, y: 3 }, { x: 2, y: 4 },
  { x: 3, y: 6 }, { x: 4, y: 9 },
])
const fit = await Effect.runPromise(data.pipe(
  Stats.ols({ response: $ => $.y, predictors: $ => ({ size: $.x }) }),
  Effect.provide(Frame.local),
))
const constraints: [Constraint<"size">, Constraint<"size">] = [
  { weights: { size: 1 } }, { intercept: 1, weights: {} },
]
const joint: WaldResult = await Effect.runPromise(Stats.wald(fit, constraints))
console.log(JSON.stringify([joint.reference, joint.df, joint.dfResidual]))
```

Результат

```json
["F",2,2]
```

## См. также

- [Прогноз продаж](/foldy/ru/docs/regression.md)

[`Stats.wald`](/foldy/ru/docs/reference/stats/Stats.wald.md) · [`Constraint`](/foldy/ru/docs/reference/stats/Constraint.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/wald.ts#L7)
