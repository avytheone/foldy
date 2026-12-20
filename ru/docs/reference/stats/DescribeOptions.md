# DescribeOptions

`@foldy/stats` · type

Задаёт число степеней свободы, вычитаемое при расчёте дисперсии. Селектор `value` и настройки выборки добавляют другие типы аргумента метода.

```ts
import type { DescribeOptions } from "@foldy/stats"
```

## TypeScript

```ts
interface DescribeOptions {
    readonly ddof?: number;
}
```

- [`DescribeOptions.ddof`](/foldy/ru/docs/reference/stats/DescribeOptions/#member-ddof) — Укажите неотрицательное безопасное целое. При `0 < n <= ddof` среднее доступно, а дисперсия, стандартное отклонение и стандартная ошибка равны `null`. По умолчанию `1`.

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type Description, type DescribeOptions } from "@foldy/stats"

const data = Frame.fromRows([{ x: 1 }, { x: null }, { x: 5 }])
const settings: DescribeOptions = { ddof: 1 }
const read = data.pipe(
  Stats.describe({ value: $ => $.x, ...settings }),
  Effect.provide(Frame.local),
)
const result: Description = await Effect.runPromise(read)
console.log(JSON.stringify({ n: result.n, mean: result.mean, variance: result.variance }))
```

Результат

```json
{"n":2,"mean":3,"variance":8}
```

## Поведение

Параметр `ddof` — неотрицательное безопасное целое. Делитель равен `n - ddof`. Для выборочной оценки оставьте единицу по умолчанию. Чтобы описать всю наблюдаемую совокупность, задайте ноль.

## См. также

- [Описать выборку с пропусками](/foldy/ru/docs/describe-sample.md)

[`Stats.describe`](/foldy/ru/docs/reference/stats/Stats.describe.md) · [`Description`](/foldy/ru/docs/reference/stats/Description.md) · [`SampleOptions`](/foldy/ru/docs/reference/stats/SampleOptions.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/descriptive.ts#L26)
