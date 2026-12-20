# Stats.adjustPValues

`@foldy/stats` · function

Корректирует семейство p-значений для множественных сравнений, сохраняя порядок и исходный массив. Включите все запланированные проверки, даже с большими p-значениями.

```ts
import { Stats } from "@foldy/stats"
```

```text
Stats.adjustPValues(values, options)
pipe(values, Stats.adjustPValues(options))
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

### Прямой вызов

```ts
import { Effect } from "effect"
import { Stats, type AdjustmentOptions } from "@foldy/stats"

const adjust: AdjustmentOptions = { method: "holm" }
const read = Stats.adjustPValues([0.3, 0.01, 0.02], adjust)
console.log(JSON.stringify(await Effect.runPromise(read)))
```

### Внутри pipe

```ts
import { Effect, pipe } from "effect"
import { Stats, type AdjustmentOptions } from "@foldy/stats"

const adjust: AdjustmentOptions = { method: "holm" }
const read = pipe([0.3, 0.01, 0.02], Stats.adjustPValues(adjust))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

### Результат обоих вариантов

```json
[0.3,0.03,0.04]
```

## Поведение

Возвращает Effect без требований к сервисам. Пустой массив даёт пустой массив. Отсутствующий или неизвестный метод и значения вне [0, 1], включая NaN, дают `InvalidArgument`.

## TypeScript

Перегрузка 1

```ts
(options: AdjustmentOptions): (values: readonly number[]) => Adjusted
```

Перегрузка 2

```ts
(values: readonly number[], options: AdjustmentOptions): Adjusted
```

### Типы из сигнатуры

```ts
type Adjusted = Effect.Effect<ReadonlyArray<number>, StatsError>;
```

## См. также

- [Сравнение плейлистов](/foldy/ru/docs/groups-and-ranks.md)

- [Выбрать плейлист](/foldy/ru/docs/examples/stats/playlists.md)

[`AdjustmentOptions`](/foldy/ru/docs/reference/stats/AdjustmentOptions.md) · [`TestResult`](/foldy/ru/docs/reference/stats/TestResult.md) · [`StatsError`](/foldy/ru/docs/reference/stats/StatsError.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/adjustment.ts#L13)
