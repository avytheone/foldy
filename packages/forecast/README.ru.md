# `@foldy/forecast`

[Прогноз продаж](https://avytheone.github.io/foldy/ru/docs/forecast/) · [Сравнение методов](https://avytheone.github.io/foldy/ru/docs/evaluate-forecast/) · [API](https://avytheone.github.io/foldy/ru/docs/reference/#forecast) · [Примеры](https://avytheone.github.io/foldy/ru/docs/examples/) · [English](README.md)

Постройте прогноз по регулярному временному ряду в Foldy. Обучите модель на типизированном фрейме, получите прогноз по дням и за весь период, затем проверьте прошлые заказы без доступа к будущим продажам.

| Руководство | API | Пример |
| --- | --- | --- |
| [Заказ на неделю](https://avytheone.github.io/foldy/ru/docs/forecast/) | [`Forecast.SeasonalNaive`](https://avytheone.github.io/foldy/ru/docs/forecast-api/#Forecast.SeasonalNaive) | [relay.ts](https://avytheone.github.io/foldy/ru/docs/examples/forecast/relay/) |
| [Оптики во временном ряду](https://avytheone.github.io/foldy/ru/docs/optics/) | [`Forecast.series`](https://avytheone.github.io/foldy/ru/docs/forecast-api/#Forecast.series) | [week-11.ts](https://avytheone.github.io/foldy/ru/docs/examples/forecast/week-11/) |
| [Сглаживание](https://avytheone.github.io/foldy/ru/docs/smoothing/) | [`Forecast.HoltWinters`](https://avytheone.github.io/foldy/ru/docs/forecast-api/#Forecast.HoltWinters) | [components.ts](https://avytheone.github.io/foldy/ru/docs/examples/forecast/components/) |
| [Изменения и ошибки](https://avytheone.github.io/foldy/ru/docs/arima/) | [`Forecast.Arima`](https://avytheone.github.io/foldy/ru/docs/forecast-api/#Forecast.Arima) | [changes.ts](https://avytheone.github.io/foldy/ru/docs/examples/forecast/changes/) |
| [Проверка прогноза](https://avytheone.github.io/foldy/ru/docs/backtesting/) | [`Forecast.backtest`](https://avytheone.github.io/foldy/ru/docs/forecast-api/#Forecast.backtest) | [backtest.ts](https://avytheone.github.io/foldy/ru/docs/examples/forecast/backtest/) |
| [План закупки](https://avytheone.github.io/foldy/ru/docs/backtesting/) | [`model.total`](https://avytheone.github.io/foldy/ru/docs/forecast-api/#model.total) | [next-week.ts](https://avytheone.github.io/foldy/ru/docs/examples/forecast/next-week/) |

## Повторите прошлую неделю

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Selection } from "@foldy/frame/selection"
import { Forecast } from "@foldy/forecast"

const Sale = Schema.Struct({ day: Schema.Int, copies: Schema.Int }).pipe(Selection.withOptics)
const sales = [2, 4, 3, 4, 7, 8, 5, 4, 3, 3, 4, 6, 10, 5]
const history = Frame.fromRows(sales.map((copies, i) => ({ day: i + 1, copies })))

class LastWeek extends Forecast.SeasonalNaive("shop/LastWeek", {
  version: 1, period: 7,
  requires: Sale.fields,
  time: Sale.optic("day"), value: Sale.optic($ => $.copies),
}) {}

const program = Effect.gen(function*() {
  const model = yield* history.pipe(LastWeek.fit)
  const days = yield* model.predict({ horizon: 7 })
  const total = yield* model.total({ horizon: 7 })
  return { days: yield* Frame.collect(days), total }
})
console.log(await Effect.runPromise(program.pipe(Effect.provide(Frame.local))))
```

Прогноз на семь дней — **4, 3, 3, 4, 6, 10, 5**. Итого 35 копий. Интервал суммы учитывает связь ошибок разных дней. Только двух недель истории мало, чтобы оценить надёжность границ.

Все девять методов и `Forecast.series` принимают числовые поля и функции чтения вроде `$ => $.copies` или `copies.read`. Их можно сочетать в одном объявлении. Через `Forecast.series` удобно передать одну пару полей нескольким моделям.

## Запустите локально

У всех библиотек Foldy общая версия. Серия `0.0.*` предназначена для локальных сборок. В npm первой выйдет версия `0.1.0`.

Запускайте примеры из корня репозитория. Для библиотеки нужны `@foldy/frame`, `@foldy/stats` и Effect.

```sh
bun install --frozen-lockfile
bun packages/forecast/examples/relay.ts
bun packages/forecast/examples/week-11.ts
bun packages/forecast/examples/backtest.ts
bun packages/forecast/examples/next-week.ts
```

Выбирайте один ряд с уникальными числовыми ключами и постоянным шагом. Пропуски и разрывы дают ошибку. Обучение и проверка собирают историю в памяти. Используйте `maxRows` для ограничения входа и `maxPredictions` для ограничения числа точек проверки.
