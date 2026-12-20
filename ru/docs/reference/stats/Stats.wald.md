# Stats.wald

`@foldy/stats` · function

Совместно проверяет одно или несколько линейных ограничений с учётом ковариации, сохранённой при обучении. Передайте непустой массив независимых ограничений.

```ts
import { Stats } from "@foldy/stats"
```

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

## Поведение

В `weights` допустимы только имена обученных признаков. Неуказанные веса, вес `intercept` и `nullValue` по умолчанию нулевые. Нужны конечные числа и хотя бы один ненулевой вес. Для ненулевого веса свободного члена он должен быть в модели.

Исполнитель не требуется. Пустой набор даёт `InvalidArgument`. Зависимые ограничения, превышение числа коэффициентов или нулевая дисперсия могут дать `SingularDesign`.

## TypeScript

```ts
<A extends object, K extends string>(fit: RegressionFit<A, K>, constraints: readonly Constraint<NoInfer<K>>[]): Effect<WaldResult, StatsError, never>
```

### Другие пути импорта

- `import type { wald } from "@foldy/stats/adapter"` · `typeof wald`

## См. также

- [Прогноз продаж](/foldy/ru/docs/regression.md)

- [Проверить два коэффициента вместе](/foldy/ru/docs/examples/stats/traffic.md)

[`WaldResult`](/foldy/ru/docs/reference/stats/WaldResult.md) · [`Constraint`](/foldy/ru/docs/reference/stats/Constraint.md) · [`Stats.contrast`](/foldy/ru/docs/reference/stats/Stats.contrast.md) · [`RegressionFit`](/foldy/ru/docs/reference/stats/RegressionFit.md) · [`StatsError`](/foldy/ru/docs/reference/stats/StatsError.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/wald.ts#L18)
