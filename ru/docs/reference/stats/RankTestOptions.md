# RankTestOptions

`@foldy/stats` · type

До просмотра результата выберите `alternative` — `"two-sided"` по умолчанию, `"less"` или `"greater"`. Для разностей `greater` относится к `x - y` или к результату вычитания среднего группы false из среднего группы true. При вычислении корреляции перестановка переменных сохраняет знак.

```ts
import type { RankTestOptions } from "@foldy/stats"
```

## TypeScript

```ts
interface RankTestOptions extends TestOptions {
    readonly method?: RankMethod;
    readonly continuity?: boolean;
}
```

```ts
alternative?: Alternative
```

- [`RankTestOptions.method`](/foldy/ru/docs/reference/stats/RankTestOptions/#member-method) — Автоматический режим выбирает точный расчёт до 40 наблюдений у Манна–Уитни или до 50 ненулевых разностей у Вилкоксона. Дальше применяется нормальное приближение. По умолчанию `"auto"`.
- [`RankTestOptions.continuity`](/foldy/ru/docs/reference/stats/RankTestOptions/#member-continuity) — Для нормального приближения по умолчанию включена у Манна–Уитни и выключена у Вилкоксона. При точном расчёте поправка не применяется.
- [`RankTestOptions.alternative`](/foldy/ru/docs/reference/stats/RankTestOptions/#member-alternative) — У Манна — Уитни `greater` соответствует более высоким рангам в группе true. У Уилкоксона эта альтернатива соответствует положительным разностям `x - y`. Для обратного направления укажите `less`. По умолчанию `"two-sided"`.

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

Режим `"auto"` выбирает точный перебор до 40 полных строк для Манна — Уитни и до 50 ненулевых разностей для Уилкоксона включительно. Дальше применяется нормальное приближение с поправкой на совпадения. Принудительный `"exact"` сверх лимита даёт `InvalidArgument`.

Параметр `continuity` влияет только на нормальное приближение. По умолчанию он включён для Манна — Уитни и выключен для Уилкоксона. При точной двусторонней проверке меньший хвост с включённой границей удваивают и ограничивают результат единицей.

## См. также

- [Сравнение плейлистов](/foldy/ru/docs/groups-and-ranks.md)

[`Stats.mannWhitney`](/foldy/ru/docs/reference/stats/Stats.mannWhitney.md) · [`Stats.wilcoxon`](/foldy/ru/docs/reference/stats/Stats.wilcoxon.md) · [`RankMethod`](/foldy/ru/docs/reference/stats/RankMethod.md) · [`TestOptions`](/foldy/ru/docs/reference/stats/TestOptions.md) · [`Alternative`](/foldy/ru/docs/reference/stats/Alternative.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/ranks.ts#L8)
