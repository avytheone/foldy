# Stats.histogram

`@foldy/stats` · function

Строит групповое выражение для подсчёта частот. Внутри `Frame.summarize` передайте числовое выражение. Для оптики используйте `field.read($)`.

```ts
import { Stats } from "@foldy/stats"
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type HistogramOptions } from "@foldy/stats"

const data = Frame.fromRows([{ x: null }, { x: 2 }, { x: 4 }, { x: 5 }])
const bins: HistogramOptions = { breaks: [2, 5], closed: "left", tails: "keep" }
const plan = data.pipe(Frame.summarize($ => ({
  counts: Stats.histogram($.x, bins),
})))
const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Результат

```json
[{"counts":[0,2,1]}]
```

## Поведение

Для границ [2, 5] интервалы таковы — x < 2, 2 ≤ x < 5 и x ≥ 5. Обязательны все три настройки. Неверные границы дают `Frame.InvalidPlan` при подготовке агрегата.

Используйте локальный исполнитель. В пустой общей группе все счётчики нулевые. Значение `null` пропускается. Для `undefined`, нечисловых или неконечных значений возможна `Frame.DataViolation`. Нормализуйте необязательные поля до агрегации.

## TypeScript

```ts
(value: Expr<Numeric>, { breaks, closed, tails }: HistogramOptions): Expr<readonly number[], "group">
```

### Типы из сигнатуры

```ts
type Numeric = number | null;
```

### Другие пути импорта

- `import { histogram } from "@foldy/frame/adapter"` · `histogram`

## См. также

- [Статистика в Side B](/foldy/ru/docs/stats.md)

- [Посчитать долгие доставки](/foldy/ru/docs/examples/stats/lead-times.md)

[`HistogramOptions`](/foldy/ru/docs/reference/stats/HistogramOptions.md) · [`Frame.summarize`](/foldy/ru/docs/reference/frame/Frame.summarize.md) · [`Stats.describe`](/foldy/ru/docs/reference/stats/Stats.describe.md) · [`Frame.Expr`](/foldy/ru/docs/reference/frame/Frame.Expr.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/agg.ts#L18)
