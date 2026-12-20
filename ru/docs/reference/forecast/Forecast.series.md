# Forecast.series

`@foldy/forecast` · function

Позволяет использовать один типизированный набор селекторов времени и значения в нескольких моделях. Возвращает исходный объект параметров. Данные не читаются, регулярность не проверяется.

```ts
import { Forecast } from "@foldy/forecast"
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

Перегрузка с функциями сохраняет возможность вызывать селекторы. Перегрузка с полями сохраняет конкретную оптику и её методы. Допустима смесь оптики с функцией. Для проверки настроек без потери этой информации используйте `satisfies SeriesInput<typeof Row.fields>`.

Поле `requires` перечисляет декодированные столбцы. Выберите конечные числа `time` и `value` оптиками или выражениями. Обучение сортирует по времени и требует уникальные ключи с положительным конечным шагом `step`, по умолчанию 1. Пропуски, дубликаты и разрывы дают `InvalidObservation`.

## TypeScript

Перегрузка 1

```ts
<const C extends ColumnSchemas>(options: SeriesOptions<C>): SeriesOptions<C>
```

Перегрузка 2

```ts
<const C extends ColumnSchemas, Time extends Measurement<C> = Measurement<C>, Value extends Measurement<C> = Measurement<C>>(options: SeriesInput<C, Time, Value>): SeriesInput<C, Time, Value>
```

### Типы из сигнатуры

```ts
type Measurement<C extends ColumnSchemas> = Column<RequiredColumns<C>, number>;
```

## См. также

- [Сколько копий Relay заказать?](/foldy/ru/docs/forecast.md)

- [Повторить прошлую неделю](/foldy/ru/docs/examples/forecast/relay.md)
- [Ограничить историю 70-м днём](/foldy/ru/docs/examples/forecast/week-11.md)

[`SeriesBuilder`](/foldy/ru/docs/reference/forecast/SeriesBuilder.md) · [`SeriesInput`](/foldy/ru/docs/reference/forecast/SeriesInput.md) · [`SeriesOptions`](/foldy/ru/docs/reference/forecast/SeriesOptions.md) · [`Forecast.Naive`](/foldy/ru/docs/reference/forecast/Forecast.Naive.md) · [`Frame.field`](/foldy/ru/docs/reference/frame/Frame.field.md) · [`ColumnSchemas`](/foldy/ru/docs/reference/frame/adapter/ColumnSchemas.md) · [`Column`](/foldy/ru/docs/reference/stats/Column.md) · [`RequiredColumns`](/foldy/ru/docs/reference/frame/adapter/RequiredColumns.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/forecast/src/options.ts#L31)
