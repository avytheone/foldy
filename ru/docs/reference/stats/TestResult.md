# TestResult

`@foldy/stats` · type

Каждый тест определяет свою величину `statistic`. P-значение показывает, насколько экстремален результат при нулевой модели и выбранной альтернативе. Из него нельзя узнать вероятность истинности нулевой гипотезы. Учитывайте также размер эффекта и выборки.

```ts
import type { TestResult } from "@foldy/stats"
```

## TypeScript

```ts
interface TestResult extends SampleSize {
    readonly statistic: number;
    readonly pValue: number;
}
```

```ts
n: number
dropped: number
```

- [`TestResult.n`](/foldy/ru/docs/reference/stats/TestResult/#member-n) — Число строк, вошедших в расчёт.
- [`TestResult.dropped`](/foldy/ru/docs/reference/stats/TestResult/#member-dropped) — Число строк, исключённых из-за пропусков в выбранных столбцах. Строки, отсеянные раньше в самом запросе, сюда не входят.
- [`TestResult.pValue`](/foldy/ru/docs/reference/stats/TestResult/#member-pValue) — Вероятность получить столь же или более экстремальный результат по правилу критерия при верной нулевой модели. Сопоставьте её с величиной эффекта и допущениями.
- [`TestResult.statistic`](/foldy/ru/docs/reference/stats/TestResult/#member-statistic) — Наблюдаемое значение статистики. Единицы и направление более экстремальных отклонений зависят от выбранного критерия.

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

## См. также

- [Достаточен ли прирост?](/foldy/ru/docs/mean-tests.md)

[`SampleSize`](/foldy/ru/docs/reference/stats/SampleSize.md) · [`TTestResult`](/foldy/ru/docs/reference/stats/TTestResult.md) · [`Stats.adjustPValues`](/foldy/ru/docs/reference/stats/Stats.adjustPValues.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/internal/inference.ts#L22)
