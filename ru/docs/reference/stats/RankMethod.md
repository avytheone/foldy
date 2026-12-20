# RankMethod

`@foldy/stats` · type

Режим `"auto"` выбирает точный перебор до 40 полных строк для Манна — Уитни и до 50 ненулевых разностей для Уилкоксона включительно. Дальше применяется нормальное приближение с поправкой на совпадения. Принудительный `"exact"` сверх лимита даёт `InvalidArgument`.

```ts
import type { RankMethod } from "@foldy/stats"
```

## TypeScript

```ts
type RankMethod = "auto" | "exact" | "asymptotic";
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import {
  Stats, type MannWhitneyResult, type RankTestOptions, type RankMethod,
} from "@foldy/stats"

const data = Frame.fromRows([
  { flag: true, x: 4 }, { flag: true, x: 6 },
  { flag: false, x: 1 }, { flag: false, x: 3 },
])
const method: RankMethod = "auto"
const settings: RankTestOptions = { method }
const read = data.pipe(
  Stats.mannWhitney({ value: $ => $.x, group: $ => $.flag, ...settings }),
  Effect.provide(Frame.local),
)
const result: MannWhitneyResult = await Effect.runPromise(read)
console.log(JSON.stringify([result.method, result.superiority]))
```

Результат

```json
["exact",1]
```

## Поведение

Параметр `continuity` влияет только на нормальное приближение. По умолчанию он включён для Манна — Уитни и выключен для Уилкоксона. При точной двусторонней проверке меньший хвост с включённой границей удваивают и ограничивают результат единицей.

## См. также

- [Сравнение плейлистов](/foldy/ru/docs/groups-and-ranks.md)

[`Stats.mannWhitney`](/foldy/ru/docs/reference/stats/Stats.mannWhitney.md) · [`Stats.wilcoxon`](/foldy/ru/docs/reference/stats/Stats.wilcoxon.md) · [`RankTestOptions`](/foldy/ru/docs/reference/stats/RankTestOptions.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/ranks.ts#L7)
