# AdjustmentOptions

`@foldy/stats` · type

Выберите обязательный `method`. Методы Бонферрони и Холма контролируют вероятность хотя бы одного ложного отклонения гипотезы. Метод Бенджамини — Хохберга контролирует ожидаемую долю таких ошибок среди отклонений при независимости или подходящей положительной зависимости. Метод Бенджамини — Йекутиели допускает произвольную зависимость.

```ts
import type { AdjustmentOptions } from "@foldy/stats"
```

## TypeScript

```ts
interface AdjustmentOptions {
    readonly method: "bonferroni" | "holm" | "benjamini-hochberg" | "benjamini-yekutieli";
}
```

- [`AdjustmentOptions.method`](/foldy/ru/docs/reference/stats/AdjustmentOptions/#member-method) — Определяет контроль ошибок в семействе гипотез. Бонферрони и Холм контролируют вероятность хотя бы одного ложного отклонения. Методы Бенджамини контролируют ожидаемую долю ложных открытий.

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Stats, type AdjustmentOptions } from "@foldy/stats"

const adjust: AdjustmentOptions = { method: "holm" }
const read = Stats.adjustPValues([0.3, 0.01, 0.02], adjust)
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Результат

```json
[0.3,0.03,0.04]
```

## См. также

- [Сравнение плейлистов](/foldy/ru/docs/groups-and-ranks.md)

[`Stats.adjustPValues`](/foldy/ru/docs/reference/stats/Stats.adjustPValues.md) · [`TestResult`](/foldy/ru/docs/reference/stats/TestResult.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/adjustment.ts#L6)
