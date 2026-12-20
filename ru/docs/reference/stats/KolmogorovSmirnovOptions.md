# KolmogorovSmirnovOptions

`@foldy/stats` · type

Передайте готовое непрерывное распределение, например результат `yield* Distribution.normal()`. Дискретное распределение даёт `InvalidArgument`.

```ts
import type { KolmogorovSmirnovOptions } from "@foldy/stats"
```

## TypeScript

```ts
interface KolmogorovSmirnovOptions {
    readonly distribution: ContinuousDistribution;
}
```

- [`KolmogorovSmirnovOptions.distribution`](/foldy/ru/docs/reference/stats/KolmogorovSmirnovOptions/#member-distribution) — Задайте непрерывное распределение заранее. Оценивание параметров по проверяемой выборке нарушает обычную калибровку критерия.

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import {
  Distribution, Stats, type KolmogorovSmirnovOptions, type KolmogorovSmirnovResult,
} from "@foldy/stats"

const data = Frame.fromRows([{ x: -1 }, { x: 0 }, { x: 1 }])
const read = Effect.gen(function* () {
  const law: KolmogorovSmirnovOptions = { distribution: yield* Distribution.normal() }
  return yield* Stats.kolmogorovSmirnov(data, { value: $ => $.x, ...law })
})
const result: KolmogorovSmirnovResult =
  await Effect.runPromise(read.pipe(Effect.provide(Frame.local)))
console.log(JSON.stringify([result.method, result.ties]))
```

Результат

```json
["asymptotic",false]
```

## См. также

- [Какая неделя изменила прогноз?](/foldy/ru/docs/diagnostics.md)

[`Stats.kolmogorovSmirnov`](/foldy/ru/docs/reference/stats/Stats.kolmogorovSmirnov.md) · [`ContinuousDistribution`](/foldy/ru/docs/reference/stats/ContinuousDistribution.md) · [`Distribution.normal`](/foldy/ru/docs/reference/stats/Distribution.normal.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/diagnostics.ts#L10)
