# BinomialTestResult

`@foldy/stats` · type

Поле `probability` хранит значение нулевой гипотезы. В `statistic` и `proportion` записано число успехов, делённое на число полных испытаний. Точный интервал Клоппера — Пирсона остаётся в пределах [0, 1].

```ts
import type { BinomialTestResult } from "@foldy/stats"
```

## TypeScript

```ts
interface BinomialTestResult extends TestResult {
    readonly alternative: Alternative;
    readonly probability: number;
    readonly successes: number;
    readonly proportion: number;
    readonly confidenceInterval: ConfidenceInterval;
}
```

```ts
statistic: number
pValue: number
n: number
dropped: number
```

- [`BinomialTestResult.n`](/foldy/ru/docs/reference/stats/BinomialTestResult/#member-n) — Число строк, вошедших в расчёт.
- [`BinomialTestResult.dropped`](/foldy/ru/docs/reference/stats/BinomialTestResult/#member-dropped) — Число строк, исключённых из-за пропусков в выбранных столбцах. Строки, отсеянные раньше в самом запросе, сюда не входят.
- [`BinomialTestResult.pValue`](/foldy/ru/docs/reference/stats/BinomialTestResult/#member-pValue) — Вероятность получить столь же или более экстремальный результат по правилу критерия при верной нулевой модели. Сопоставьте её с величиной эффекта и допущениями.
- [`BinomialTestResult.alternative`](/foldy/ru/docs/reference/stats/BinomialTestResult/#member-alternative) — Направление проверки. Заранее решите, какие отклонения будут свидетельствовать против нулевой гипотезы.
- [`BinomialTestResult.successes`](/foldy/ru/docs/reference/stats/BinomialTestResult/#member-successes) — Количество исходов `true` среди `n` испытаний.
- [`BinomialTestResult.proportion`](/foldy/ru/docs/reference/stats/BinomialTestResult/#member-proportion) — Наблюдаемая доля `successes / n`.
- [`BinomialTestResult.probability`](/foldy/ru/docs/reference/stats/BinomialTestResult/#member-probability) — Вероятность успеха по нулевой гипотезе.
- [`BinomialTestResult.statistic`](/foldy/ru/docs/reference/stats/BinomialTestResult/#member-statistic) — Совпадает с `proportion`. Точное число успехов берите из `successes`. При умножении доли на `n` возможна погрешность округления.
- [`BinomialTestResult.confidenceInterval`](/foldy/ru/docs/reference/stats/BinomialTestResult/#member-confidenceInterval) — Точный интервал Клоппера — Пирсона для вероятности успеха. Границы остаются между 0 и 1 даже при односторонней проверке.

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

[`Stats.binomialTest`](/foldy/ru/docs/reference/stats/Stats.binomialTest.md) · [`ConfidenceInterval`](/foldy/ru/docs/reference/stats/ConfidenceInterval.md) · [`TestResult`](/foldy/ru/docs/reference/stats/TestResult.md) · [`Alternative`](/foldy/ru/docs/reference/stats/Alternative.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/counts.ts#L12)
