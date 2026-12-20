# SeriesOptions

`@foldy/forecast` · type

Настройки ряда с функциями выбора. Этот тип нужен, если последующий код вызывает оба селектора. Предел `maxRows` ограничивает всю историю, включая проверку на прошлом.

```ts
import type { SeriesOptions } from "@foldy/forecast"
```

## TypeScript

```ts
interface SeriesOptions<C extends ColumnSchemas> {
    readonly requires: C;
    readonly time: Selector<RequiredColumns<C>, number>;
    readonly value: Selector<RequiredColumns<C>, number>;
    readonly step?: number;
    readonly maxRows?: number;
}
```

- [`SeriesOptions.requires`](/foldy/ru/docs/reference/forecast/SeriesOptions/#member-requires) — Опишите декодированные столбцы. Проверьте внешние данные на входе.
- [`SeriesOptions.time`](/foldy/ru/docs/reference/forecast/SeriesOptions/#member-time) — Конечный числовой ключ. После сортировки ключи должны быть уникальны и отстоять друг от друга на одинаковый шаг.
- [`SeriesOptions.value`](/foldy/ru/docs/reference/forecast/SeriesOptions/#member-value) — Конечное числовое наблюдение для этого ключа. Разберитесь с пропущенными периодами до обучения.
- [`SeriesOptions.step`](/foldy/ru/docs/reference/forecast/SeriesOptions/#member-step) — Конечное положительное расстояние между соседними ключами в тех же единицах, что и `time`. По умолчанию `1`.
- [`SeriesOptions.maxRows`](/foldy/ru/docs/reference/forecast/SeriesOptions/#member-maxRows) — Неотрицательное безопасное целое. Без лимита сбор может занять всю доступную память. Лишняя строка даёт `Frame.OutputLimitExceeded` без частичного результата.

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import type { SeriesOptions } from "@foldy/forecast"

const Row = Schema.Struct({ day: Schema.Number, units: Schema.Number })
const daily = {
  requires: Row.fields,
  time: $ => $.day, value: $ => $.units,
} satisfies SeriesOptions<typeof Row.fields>

const data = Frame.fromRows([{ day: 2, units: 7 }, { day: 1, units: 4 }])
const preview = data.pipe(
  Frame.orderBy($ => [daily.time($).asc()]),
  Frame.select($ => ({ observed: daily.value($) })),
)
const run = Frame.collect(preview).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(run)))
```

Результат

```json
[{"observed":4},{"observed":7}]
```

## Поведение

Для сочетания полей с функциями используйте `SeriesInput`. В обеих формах требуются конечные числовые наблюдения, уникальные числовые ключи и постоянный положительный шаг, по умолчанию 1.

При обучении исполнитель фрейма читает проекцию, выбранная история хранится в памяти. Без `maxRows` верхней границы нет, превышение лимита даёт `Frame.OutputLimitExceeded`. Пустая или короткая история даёт `InsufficientData`. Ошибки и требования источника сохраняются.

## См. также

- [Сколько копий Relay заказать?](/foldy/ru/docs/forecast.md)

[`Forecast.series`](/foldy/ru/docs/reference/forecast/Forecast.series.md) · [`SeriesInput`](/foldy/ru/docs/reference/forecast/SeriesInput.md) · [`SampleOptions`](/foldy/ru/docs/reference/stats/SampleOptions.md) · [`ColumnSchemas`](/foldy/ru/docs/reference/frame/adapter/ColumnSchemas.md) · [`Selector`](/foldy/ru/docs/reference/stats/Selector.md) · [`RequiredColumns`](/foldy/ru/docs/reference/frame/adapter/RequiredColumns.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/forecast/src/options.ts#L5)
