# law.cdf

`@foldy/stats` · member

Синхронно возвращает вероятность получить значение не выше порога для уже построенного распределения.

```ts
import { Distribution } from "@foldy/stats"
```

`law: ProbabilityDistribution` · [`ProbabilityDistribution`](/foldy/ru/docs/reference/stats/ProbabilityDistribution.md)

```text
law.cdf(0)
```

Результат `number`

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Distribution } from "@foldy/stats"

const law = await Effect.runPromise(Distribution.normal())
const value = law.cdf(0)
console.log(JSON.stringify(value))
```

Результат

```json
0.5
```

## Поведение

У счётного распределения граница включена. Дробный порог округляется вниз. Для вероятности превышения высокого порога используйте `law.survival`, чтобы не вычитать близкие числа.

## TypeScript

```ts
(value: number): number
```

## См. также

- [Спрос и распределения](/foldy/ru/docs/distributions.md)

[`law.survival`](/foldy/ru/docs/reference/stats/law.survival.md) · [`law.quantile`](/foldy/ru/docs/reference/stats/law.quantile.md) · [`Stats.empirical`](/foldy/ru/docs/reference/stats/Stats.empirical.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/distribution.ts#L19)
