# CorrelationMethod

`@foldy/stats` · type

Коэффициент Пирсона по умолчанию измеряет линейную связь. Для Спирмена совпадающим значениям присваивают средние ранги. Коэффициент τ-b Кендалла сопоставляет согласованные и несогласованные пары с поправкой на совпадения.

```ts
import type { CorrelationMethod } from "@foldy/stats"
```

## TypeScript

```ts
type CorrelationMethod = "pearson" | "spearman" | "kendall";
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import {
  Stats, type Correlation, type CorrelationOptions, type CorrelationMethod,
} from "@foldy/stats"

const data = Frame.fromRows([{ x: 1, y: 6 }, { x: 2, y: 4 }, { x: 3, y: 2 }])
const method: CorrelationMethod = "spearman"
const settings: CorrelationOptions = { method }
const read = data.pipe(
  Stats.correlation({ x: $ => $.x, y: $ => $.y, ...settings }),
  Effect.provide(Frame.local),
)
const result: Correlation = await Effect.runPromise(read)
console.log(JSON.stringify([result.method, result.coefficient]))
```

Результат

```json
["spearman",-1]
```

## См. также

- [Прослушивания и продажи](/foldy/ru/docs/correlation.md)

[`Stats.correlation`](/foldy/ru/docs/reference/stats/Stats.correlation.md) · [`Stats.correlationMatrix`](/foldy/ru/docs/reference/stats/Stats.correlationMatrix.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/correlation.ts#L14)
