# ConfidenceOptions

`@foldy/stats` · type

Выберите доверительный уровень строго между 0 и 1, по умолчанию 0,95. Двусторонний интервал делит оставшуюся вероятность поровну между хвостами. Односторонний оставляет её в одном хвосте.

```ts
import type { ConfidenceOptions } from "@foldy/stats"
```

## TypeScript

```ts
interface ConfidenceOptions extends TestOptions {
    readonly confidence?: number;
}
```

```ts
alternative?: Alternative
```

- [`ConfidenceOptions.confidence`](/foldy/ru/docs/reference/stats/ConfidenceOptions/#member-confidence) — Уровень доверия строго между 0 и 1. По умолчанию `0.95`.
- [`ConfidenceOptions.alternative`](/foldy/ru/docs/reference/stats/ConfidenceOptions/#member-alternative) — Варианты `less` и `greater` задают одностороннюю проверку. Выберите направление до просмотра результатов. По умолчанию `"two-sided"`.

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

До просмотра результата выберите `alternative` — `"two-sided"` по умолчанию, `"less"` или `"greater"`. Для разностей `greater` относится к `x - y` или к результату вычитания среднего группы false из среднего группы true. При вычислении корреляции перестановка переменных сохраняет знак.

## См. также

- [Достаточен ли прирост?](/foldy/ru/docs/mean-tests.md)

[`Alternative`](/foldy/ru/docs/reference/stats/Alternative.md) · [`ConfidenceInterval`](/foldy/ru/docs/reference/stats/ConfidenceInterval.md) · [`Stats.tTest`](/foldy/ru/docs/reference/stats/Stats.tTest.md) · [`TestOptions`](/foldy/ru/docs/reference/stats/TestOptions.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/internal/inference.ts#L10)
