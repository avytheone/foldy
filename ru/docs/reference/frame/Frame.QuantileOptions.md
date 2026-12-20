# Frame.QuantileOptions

`@foldy/frame` · type

Фиксирует способ расчёта квантиля и результат для пустой выборки.

```ts
import type { Frame } from "@foldy/frame"
```

`Frame.QuantileOptions`

## TypeScript

```ts
interface QuantileOptions {
    readonly method: QuantileMethod;
    readonly empty?: "null";
}
```

- [`Frame.QuantileOptions.method`](/foldy/ru/docs/reference/frame/Frame.QuantileOptions/#member-method) — `nearestRank` выбирает наблюдавшееся значение. `linear` интерполирует между соседними рангами.
- [`Frame.QuantileOptions.empty`](/foldy/ru/docs/reference/frame/Frame.QuantileOptions/#member-empty) — Поддерживается только `null`. Это значение по умолчанию для групп. При работе с серией укажите его явно.

### Типы из сигнатуры

```ts
type QuantileMethod = "nearestRank" | "linear";
```

### Другие пути импорта

- `import type { QuantileOptions } from "@foldy/frame/adapter"` · `QuantileOptions`

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const data: Frame.Series<number | null> = Frame.fromValues([0, null, 4])
const options = { method: "linear", empty: "null" } satisfies Frame.QuantileOptions
const median = data.pipe(Frame.quantile(0.5, options))
console.log(JSON.stringify(
  await Effect.runPromise(median.pipe(Effect.provide(Frame.local))),
))
```

Результат

```json
2
```

## Поведение

Задайте `method`. Вариант `"linear"` интерполирует по позиции `p × (n − 1)` в отсортированном массиве с нумерацией от нуля. Вариант `"nearestRank"` выбирает наблюдение `ceil(p × n)` при нумерации от единицы, а при нуле — минимум. Для [0, 4] линейная интерполяция даёт медиану 2, ближайший ранг — 0.

Для группы по умолчанию действует `empty: "null"`. Для серии укажите это явно. Пропуски не участвуют. Пустая выборка даёт `null`.

## См. также

- [Группы и квантили](/foldy/ru/docs/aggregation.md)

[`Frame.quantile`](/foldy/ru/docs/reference/frame/Frame.quantile.md) · [`Frame.Series`](/foldy/ru/docs/reference/frame/Frame.Series-type.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/agg.ts#L8)
