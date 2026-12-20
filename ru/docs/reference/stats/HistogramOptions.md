# HistogramOptions

`@foldy/stats` · type

Задайте хотя бы одну конечную границу. Границы должны строго возрастать. Интервалы включают левый край. Оба хвоста сохраняются, поэтому счётчиков на один больше, чем границ.

```ts
import type { HistogramOptions } from "@foldy/stats"
```

## TypeScript

```ts
interface HistogramOptions {
    readonly breaks: readonly number[];
    readonly closed: "left";
    readonly tails: "keep";
}
```

- [`HistogramOptions.breaks`](/foldy/ru/docs/reference/stats/HistogramOptions/#member-breaks) — Одна или несколько конечных границ в строго возрастающем порядке.
- [`HistogramOptions.closed`](/foldy/ru/docs/reference/stats/HistogramOptions/#member-closed) — При `left` значение на границе попадает в интервал, который с неё начинается.
- [`HistogramOptions.tails`](/foldy/ru/docs/reference/stats/HistogramOptions/#member-tails) — Режим `keep` сохраняет оба крайних интервала. Интервалов на один больше, чем границ.

### Другие пути импорта

- `import type { HistogramOptions } from "@foldy/frame/adapter"` · `HistogramOptions`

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

## См. также

- [Статистика в Side B](/foldy/ru/docs/stats.md)

[`Stats.histogram`](/foldy/ru/docs/reference/stats/Stats.histogram.md) · [`Frame.summarize`](/foldy/ru/docs/reference/frame/Frame.summarize.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/internal/expression.ts#L25)
