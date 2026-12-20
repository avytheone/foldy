# ContrastOptions

`@foldy/stats` · type

Задаёт комбинацию коэффициентов, опорное значение и при необходимости направление или доверительный уровень. Для GLM оценка также остаётся в шкале коэффициентов.

```ts
import type { ContrastOptions } from "@foldy/stats"
```

## TypeScript

```ts
type ContrastOptions<K extends string> = Constraint<K> & ConfidenceOptions;
```

```ts
weights: Readonly<Partial<Record<K, number>>>
intercept?: number
nullValue?: number
confidence?: number
alternative?: Alternative
```

- [`ContrastOptions.weights`](/foldy/ru/docs/reference/stats/ContrastOptions/#member-weights) — Коэффициенты модели умножаются на соответствующие веса и складываются. Для пропущенного члена вес равен нулю.
- [`ContrastOptions.intercept`](/foldy/ru/docs/reference/stats/ContrastOptions/#member-intercept) — Вес свободного члена модели. По умолчанию `0`.
- [`ContrastOptions.nullValue`](/foldy/ru/docs/reference/stats/ContrastOptions/#member-nullValue) — Проверяемое гипотетическое значение в единицах оценки. По умолчанию `0`.
- [`ContrastOptions.confidence`](/foldy/ru/docs/reference/stats/ContrastOptions/#member-confidence) — По умолчанию берётся уровень доверия из обученной модели. Новое значение должно лежать строго между 0 и 1.
- [`ContrastOptions.alternative`](/foldy/ru/docs/reference/stats/ContrastOptions/#member-alternative) — Варианты `less` и `greater` задают одностороннюю проверку. Выберите направление до просмотра результатов. По умолчанию `"two-sided"`.

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type ContrastOptions } from "@foldy/stats"

const data = Frame.fromRows([
  { x: 1, y: 3 }, { x: 2, y: 4 },
  { x: 3, y: 6 }, { x: 4, y: 9 },
])
const fit = await Effect.runPromise(data.pipe(
  Stats.ols({ response: $ => $.y, predictors: $ => ({ size: $.x }) }),
  Effect.provide(Frame.local),
))
const change: ContrastOptions<"size"> = { weights: { size: 2 } }
const comparison = await Effect.runPromise(Stats.contrast(fit, change))
console.log(JSON.stringify(Number(comparison.estimate.toFixed(2))))
```

Результат

```json
4
```

## Поведение

В `weights` допустимы только имена обученных признаков. Неуказанные веса, вес `intercept` и `nullValue` по умолчанию нулевые. Нужны конечные числа и хотя бы один ненулевой вес. Для ненулевого веса свободного члена он должен быть в модели.

## См. также

- [Прогноз продаж](/foldy/ru/docs/regression.md)

[`Stats.contrast`](/foldy/ru/docs/reference/stats/Stats.contrast.md) · [`Constraint`](/foldy/ru/docs/reference/stats/Constraint.md) · [`ConfidenceOptions`](/foldy/ru/docs/reference/stats/ConfidenceOptions.md) · [`Alternative`](/foldy/ru/docs/reference/stats/Alternative.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/regression.ts#L296)
