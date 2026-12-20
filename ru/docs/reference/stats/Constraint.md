# Constraint

`@foldy/stats` · type

В `weights` допустимы только имена обученных признаков. Неуказанные веса, вес `intercept` и `nullValue` по умолчанию нулевые. Нужны конечные числа и хотя бы один ненулевой вес. Для ненулевого веса свободного члена он должен быть в модели.

```ts
import type { Constraint } from "@foldy/stats"
```

## TypeScript

```ts
interface Constraint<K extends string> {
    readonly weights: Readonly<Partial<Record<K, number>>>;
    readonly intercept?: number;
    readonly nullValue?: number;
}
```

- [`Constraint.weights`](/foldy/ru/docs/reference/stats/Constraint/#member-weights) — Коэффициенты модели умножаются на соответствующие веса и складываются. Для пропущенного члена вес равен нулю.
- [`Constraint.intercept`](/foldy/ru/docs/reference/stats/Constraint/#member-intercept) — Вес свободного члена модели. По умолчанию `0`.
- [`Constraint.nullValue`](/foldy/ru/docs/reference/stats/Constraint/#member-nullValue) — Проверяемое гипотетическое значение в единицах оценки. По умолчанию `0`.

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

[`Stats.wald`](/foldy/ru/docs/reference/stats/Stats.wald.md) · [`Stats.contrast`](/foldy/ru/docs/reference/stats/Stats.contrast.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/regression.ts#L290)
