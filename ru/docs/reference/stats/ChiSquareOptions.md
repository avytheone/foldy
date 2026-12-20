# ChiSquareOptions

`@foldy/stats` · type

Предел `maxCells` — положительное безопасное целое, по умолчанию 1 000 000. До выделения памяти проверяется произведение чисел категорий. Поправка Йейтса на непрерывность (`correction: true`) доступна лишь для таблиц 2 × 2 и по умолчанию выключена. Нарушения дают `InvalidArgument`.

```ts
import type { ChiSquareOptions } from "@foldy/stats"
```

## TypeScript

```ts
interface ChiSquareOptions {
    readonly correction?: boolean;
    readonly maxCells?: number;
}
```

- [`ChiSquareOptions.correction`](/foldy/ru/docs/reference/stats/ChiSquareOptions/#member-correction) — Поправка Йейтса на непрерывность доступна только для таблицы 2 × 2. По умолчанию `false`.
- [`ChiSquareOptions.maxCells`](/foldy/ru/docs/reference/stats/ChiSquareOptions/#member-maxCells) — Положительное безопасное целое. Размер таблицы проверяется до выделения памяти под ячейки. По умолчанию `1000000`.

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type ChiSquareResult, type ChiSquareOptions } from "@foldy/stats"

const data = Frame.fromRows([
  { a: true, b: true }, { a: true, b: true }, { a: true, b: false },
  { a: false, b: true }, { a: false, b: false }, { a: false, b: false },
])
const settings: ChiSquareOptions = { maxCells: 4 }
const read = data.pipe(
  Stats.chiSquareTest({ row: $ => $.a, column: $ => $.b, ...settings }),
  Effect.provide(Frame.local),
)
const result: ChiSquareResult = await Effect.runPromise(read)
console.log(JSON.stringify([result.df, result.minExpected]))
```

Результат

```json
[1,1.5]
```

## См. также

- [Приглашения и покупки](/foldy/ru/docs/proportions.md)

[`Stats.chiSquareTest`](/foldy/ru/docs/reference/stats/Stats.chiSquareTest.md) · [`ChiSquareResult`](/foldy/ru/docs/reference/stats/ChiSquareResult.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/counts.ts#L107)
