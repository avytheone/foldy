# BinomialTestOptions

`@foldy/stats` · type

Параметр `probability` обязателен и допускает 0 и 1. Доверительный уровень исключает обе границы и по умолчанию равен 0,95. Недопустимые параметры дают `InvalidArgument`.

```ts
import type { BinomialTestOptions } from "@foldy/stats"
```

## TypeScript

```ts
interface BinomialTestOptions extends ConfidenceOptions {
    readonly probability: number;
}
```

```ts
confidence?: number
alternative?: Alternative
```

- [`BinomialTestOptions.probability`](/foldy/ru/docs/reference/stats/BinomialTestOptions/#member-probability) — Вероятность успеха по проверяемой гипотезе от 0 до 1 включительно.
- [`BinomialTestOptions.confidence`](/foldy/ru/docs/reference/stats/BinomialTestOptions/#member-confidence) — Уровень доверия строго между 0 и 1. По умолчанию `0.95`.
- [`BinomialTestOptions.alternative`](/foldy/ru/docs/reference/stats/BinomialTestOptions/#member-alternative) — Варианты `less` и `greater` задают одностороннюю проверку. Выберите направление до просмотра результатов. По умолчанию `"two-sided"`.

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type BinomialTestResult, type BinomialTestOptions } from "@foldy/stats"

const data = Frame.fromRows([
  { a: true, b: true }, { a: true, b: true }, { a: true, b: false },
  { a: false, b: true }, { a: false, b: false }, { a: false, b: false },
])
const settings: BinomialTestOptions = { probability: 0.5 }
const read = data.pipe(
  Stats.binomialTest({ success: $ => $.b, ...settings }),
  Effect.provide(Frame.local),
)
const result: BinomialTestResult = await Effect.runPromise(read)
console.log(JSON.stringify([result.successes, result.proportion]))
```

Результат

```json
[3,0.5]
```

## См. также

- [Приглашения и покупки](/foldy/ru/docs/proportions.md)

[`Stats.binomialTest`](/foldy/ru/docs/reference/stats/Stats.binomialTest.md) · [`ConfidenceOptions`](/foldy/ru/docs/reference/stats/ConfidenceOptions.md) · [`Alternative`](/foldy/ru/docs/reference/stats/Alternative.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/counts.ts#L8)
