# SeriesInput

`@foldy/forecast` · type

Допускает для обеих ролей оптики или селекторы. Параметры `Time` и `Value` сохраняют типы переданных способов чтения по отдельности.

```ts
import type { SeriesInput } from "@foldy/forecast"
```

## TypeScript

```ts
type SeriesInput<C extends ColumnSchemas, Time extends Measurement<C> = Measurement<C>, Value extends Measurement<C> = Measurement<C>> = Omit<SeriesOptions<C>, "time" | "value"> & {
    readonly time: Time;
    readonly value: Value;
};
```

```ts
maxRows?: number
step?: number
requires: C
```

- [`SeriesInput.requires`](/foldy/ru/docs/reference/forecast/SeriesInput/#member-requires) — Опишите декодированные столбцы. Проверьте внешние данные на входе.
- [`SeriesInput.time`](/foldy/ru/docs/reference/forecast/SeriesInput/#member-time) — Конечный числовой ключ. После сортировки ключи должны быть уникальны и отстоять друг от друга на одинаковый шаг.
- [`SeriesInput.value`](/foldy/ru/docs/reference/forecast/SeriesInput/#member-value) — Конечное числовое наблюдение для этого ключа. Разберитесь с пропущенными периодами до обучения.
- [`SeriesInput.step`](/foldy/ru/docs/reference/forecast/SeriesInput/#member-step) — Конечное положительное расстояние между соседними ключами в тех же единицах, что и `time`. По умолчанию `1`.
- [`SeriesInput.maxRows`](/foldy/ru/docs/reference/forecast/SeriesInput/#member-maxRows) — Неотрицательное безопасное целое. Без лимита сбор может занять всю доступную память. Лишняя строка даёт `Frame.OutputLimitExceeded` без частичного результата.

### Типы из сигнатуры

```ts
type Measurement<C extends ColumnSchemas> = Column<RequiredColumns<C>, number>;
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Forecast, type SeriesInput, type SeriesBuilder } from "@foldy/forecast"

const Row = Schema.Struct({ day: Schema.Number, units: Schema.Number })
const makeSeries: SeriesBuilder = Forecast.series
const daily = makeSeries({
  requires: Row.fields,
  time: Frame.field(Row, "day"), value: $ => $.units,
} satisfies SeriesInput<typeof Row.fields>)
class Demand extends Forecast.Naive("lab/Demand", {
  ...daily, version: 1,
}) {}
const data = Frame.fromRows([{ day: 1, units: 7 }, { day: 2, units: 4 }])
const read = data.pipe(Demand.fit, Effect.provide(Frame.local))
const model = await Effect.runPromise(read)
console.log(JSON.stringify([daily.time.name, model.lastTime]))
```

Результат

```json
["day",2]
```

## Поведение

Поле `requires` перечисляет декодированные столбцы. Выберите конечные числа `time` и `value` оптиками или выражениями. Обучение сортирует по времени и требует уникальные ключи с положительным конечным шагом `step`, по умолчанию 1. Пропуски, дубликаты и разрывы дают `InvalidObservation`.

## См. также

- [Сколько копий Relay заказать?](/foldy/ru/docs/forecast.md)

[`Forecast.series`](/foldy/ru/docs/reference/forecast/Forecast.series.md) · [`SeriesOptions`](/foldy/ru/docs/reference/forecast/SeriesOptions.md) · [`Column`](/foldy/ru/docs/reference/stats/Column.md) · [`ColumnSchemas`](/foldy/ru/docs/reference/frame/adapter/ColumnSchemas.md) · [`RequiredColumns`](/foldy/ru/docs/reference/frame/adapter/RequiredColumns.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/forecast/src/options.ts#L19)
