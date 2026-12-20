# ConfidenceInterval

`@foldy/stats` · type

Границы интервала при заданном уровне покрытия. Обычно интервал строят для параметра. В `Stats.estimate` с `interval: "prediction"` целью служит одно будущее наблюдение. Значение `null` обозначает неограниченный конец. Если область значений ограничена, односторонний интервал может доходить до её края.

```ts
import type { ConfidenceInterval } from "@foldy/stats"
```

## TypeScript

```ts
interface ConfidenceInterval {
    readonly level: number;
    readonly lower: number | null;
    readonly upper: number | null;
}
```

- [`ConfidenceInterval.level`](/foldy/ru/docs/reference/stats/ConfidenceInterval/#member-level) — Номинальная доля интервалов, накрывающих цель при повторных выборках в условиях модели, например 0,95. Целью может быть параметр или будущее наблюдение.
- [`ConfidenceInterval.lower`](/foldy/ru/docs/reference/stats/ConfidenceInterval/#member-lower) — Нижняя граница. `null` обозначает отсутствие конечной границы. Для доли возможен предел 0.
- [`ConfidenceInterval.upper`](/foldy/ru/docs/reference/stats/ConfidenceInterval/#member-upper) — Верхняя граница. `null` обозначает отсутствие конечной границы. Учитывайте диапазон допустимых значений параметра.

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import {
  Stats, type ConfidenceInterval, type ConfidenceOptions,
  type Alternative, type TestResult,
} from "@foldy/stats"

const data = Frame.fromRows([{ x: 1 }, { x: 2 }, { x: 3 }])
function analyze(alternative: Alternative) {
  const options: ConfidenceOptions = { confidence: 0.95, alternative }
  return Stats.tTest(data, { value: $ => $.x, nullValue: 2, ...options })
}

const read = analyze("greater").pipe(Effect.provide(Frame.local))
const result = await Effect.runPromise(read)
const bounds: ConfidenceInterval = result.confidenceInterval
const test: TestResult = result
console.log(JSON.stringify({
  n: test.n, p: test.pValue, level: bounds.level, upper: bounds.upper,
}))
```

Результат

```json
{"n":3,"p":0.5,"level":0.95,"upper":null}
```

## Поведение

Для фиксированного параметра уровень описывает ожидаемую частоту покрытия при многократном повторении выборки и выполнении предпосылок. Уровень не задаёт вероятность для одного полученного интервала.

## См. также

- [Достаточен ли прирост?](/foldy/ru/docs/mean-tests.md)

[`ConfidenceOptions`](/foldy/ru/docs/reference/stats/ConfidenceOptions.md) · [`TTestResult`](/foldy/ru/docs/reference/stats/TTestResult.md) · [`BinomialTestResult`](/foldy/ru/docs/reference/stats/BinomialTestResult.md) · [`Stats.estimate`](/foldy/ru/docs/reference/stats/Stats.estimate.md) · [`Estimate`](/foldy/ru/docs/reference/stats/Estimate.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/internal/inference.ts#L15)
