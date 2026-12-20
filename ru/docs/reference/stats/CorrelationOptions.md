# CorrelationOptions

`@foldy/stats` · type

Выбирает коэффициент, направление проверки против нуля (по умолчанию двустороннее) и доверительный уровень (по умолчанию 0,95).

```ts
import type { CorrelationOptions } from "@foldy/stats"
```

## TypeScript

```ts
interface CorrelationOptions extends ConfidenceOptions {
    readonly method?: CorrelationMethod;
}
```

```ts
confidence?: number
alternative?: Alternative
```

- [`CorrelationOptions.method`](/foldy/ru/docs/reference/stats/CorrelationOptions/#member-method) — Пирсон для линейной связи, Спирмен для средних рангов или τ-b Кендалла для сопоставления пар. По умолчанию `"pearson"`.
- [`CorrelationOptions.confidence`](/foldy/ru/docs/reference/stats/CorrelationOptions/#member-confidence) — Уровень строго между 0 и 1. Интервал по преобразованию Фишера доступен только для коэффициента Пирсона при четырёх и более полных парах. В остальных случаях `confidenceInterval` равен `null`. По умолчанию `0.95`.
- [`CorrelationOptions.alternative`](/foldy/ru/docs/reference/stats/CorrelationOptions/#member-alternative) — Для положительной связи выберите `greater`, для отрицательной — `less`. Перестановка x и y сохраняет направление. По умолчанию `"two-sided"`.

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

## Поведение

Коэффициент Пирсона по умолчанию измеряет линейную связь. Для Спирмена совпадающим значениям присваивают средние ранги. Коэффициент τ-b Кендалла сопоставляет согласованные и несогласованные пары с поправкой на совпадения.

## См. также

- [Прослушивания и продажи](/foldy/ru/docs/correlation.md)

[`Stats.correlation`](/foldy/ru/docs/reference/stats/Stats.correlation.md) · [`CorrelationMethod`](/foldy/ru/docs/reference/stats/CorrelationMethod.md) · [`ConfidenceOptions`](/foldy/ru/docs/reference/stats/ConfidenceOptions.md) · [`Alternative`](/foldy/ru/docs/reference/stats/Alternative.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/correlation.ts#L16)
