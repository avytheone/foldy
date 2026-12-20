# GlmFamily

`@foldy/stats` · type

Для `"binomial"` используется логит и отклик true/false или 0/1. Для `"poisson"` — логарифмическая связь и неотрицательные безопасные целые счётчики. Только пуассоновская модель принимает положительную `exposure`. Её логарифм входит в формулу с фиксированным коэффициентом 1.

```ts
import type { GlmFamily } from "@foldy/stats"
```

## TypeScript

```ts
type GlmFamily = Exclude<Family, "gaussian">;
```

### Типы из сигнатуры

```ts
type Family = "gaussian" | "binomial" | "poisson";
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type GlmFit, type GlmOptions, type GlmFamily } from "@foldy/stats"

const data = Frame.fromRows([
  { x: 1, y: 3 }, { x: 2, y: 4 },
  { x: 3, y: 6 }, { x: 4, y: 9 },
])
type Row = Frame.Row<typeof data>
const family = "poisson" satisfies GlmFamily
const options: GlmOptions<Row, "size", typeof family> = {
  family, response: $ => $.y,
  predictors: $ => ({ size: $.x }),
}
const read = data.pipe(
  Stats.glm(options),
  Effect.provide(Frame.local),
)
const result: GlmFit<Row, "size", typeof family> = await Effect.runPromise(read)
console.log(JSON.stringify([result.family, result.n, result.hasExposure]))
```

Результат

```json
["poisson",4,false]
```

## См. также

- [Количество и вероятность](/foldy/ru/docs/generalized-models.md)

[`Stats.glm`](/foldy/ru/docs/reference/stats/Stats.glm.md) · [`Stats.ols`](/foldy/ru/docs/reference/stats/Stats.ols.md) · [`GlmOptions`](/foldy/ru/docs/reference/stats/GlmOptions.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/regression.ts#L19)
