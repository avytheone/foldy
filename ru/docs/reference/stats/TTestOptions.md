# TTestOptions

`@foldy/stats` · type

Ориентир задаёт среднее для одновыборочного теста и разность средних для парного или независимого сравнения. Используйте единицы исходного измерения.

```ts
import type { TTestOptions } from "@foldy/stats"
```

## TypeScript

```ts
interface TTestOptions extends ConfidenceOptions {
    readonly nullValue?: number;
}
```

```ts
confidence?: number
alternative?: Alternative
```

- [`TTestOptions.nullValue`](/foldy/ru/docs/reference/stats/TTestOptions/#member-nullValue) — Проверяемое гипотетическое значение в единицах оценки. По умолчанию `0`.
- [`TTestOptions.confidence`](/foldy/ru/docs/reference/stats/TTestOptions/#member-confidence) — Уровень доверия строго между 0 и 1. По умолчанию `0.95`.
- [`TTestOptions.alternative`](/foldy/ru/docs/reference/stats/TTestOptions/#member-alternative) — Сравнивается среднее с `nullValue`. Для парных измерений берутся разности `x - y`. Выберите `greater` для большего среднего или `less` для меньшего. По умолчанию `"two-sided"`.

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type TTestResult, type TTestOptions } from "@foldy/stats"

const data = Frame.fromRows([{ x: 1 }, { x: 2 }, { x: 3 }])
const settings: TTestOptions = { nullValue: 2, alternative: "greater" }
const read = data.pipe(
  Stats.tTest({ value: $ => $.x, ...settings }),
  Effect.provide(Frame.local),
)
const result: TTestResult = await Effect.runPromise(read)
console.log(JSON.stringify([result.estimate, result.pValue, result.confidenceInterval.upper]))
```

Результат

```json
[2,0.5,null]
```

## Поведение

Конечное значение `nullValue` по умолчанию равно нулю. Уровень `confidence` по умолчанию 0,95 и лежит строго между 0 и 1. Нулевая стандартная ошибка даёт `ConstantSample`.

До просмотра результата выберите `alternative` — `"two-sided"` по умолчанию, `"less"` или `"greater"`. Для разностей `greater` относится к `x - y` или к результату вычитания среднего группы false из среднего группы true. При вычислении корреляции перестановка переменных сохраняет знак.

## См. также

- [Достаточен ли прирост?](/foldy/ru/docs/mean-tests.md)

[`Stats.tTest`](/foldy/ru/docs/reference/stats/Stats.tTest.md) · [`Stats.pairedTTest`](/foldy/ru/docs/reference/stats/Stats.pairedTTest.md) · [`ConfidenceOptions`](/foldy/ru/docs/reference/stats/ConfidenceOptions.md) · [`Alternative`](/foldy/ru/docs/reference/stats/Alternative.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/means.ts#L8)
