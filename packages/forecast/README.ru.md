# `@foldy/forecast`

Постройте прогноз по регулярному временному ряду из типизированного фрейма Foldy. Сравните на истории девять методов, от повтора прошлого сезона до моделей Хольта — Уинтерса и ARIMA. Получите значения по шагам или сумму за весь период.

[Оценка прогноза](https://avytheone.github.io/foldy/ru/docs/evaluate-forecast/) · [Прогноз продаж](https://avytheone.github.io/foldy/ru/docs/forecast/) · [Примеры](https://avytheone.github.io/foldy/ru/docs/examples/?pkg=forecast&format=repo) · [API](https://avytheone.github.io/foldy/ru/docs/reference/#forecast) · [npm](https://www.npmjs.com/package/@foldy/forecast) · [English](README.md)

**Экспериментальная публичная версия. До 1.0 возможны несовместимые изменения.** [Что в выпуске](https://github.com/avytheone/foldy/blob/v0.1.0/releases/0.1.0.ru.md)

## Установка

```sh
npm install --save-exact effect@4.2.1 @foldy/frame@0.1.0 @foldy/stats@0.1.0 @foldy/forecast@0.1.0
```

Версии пакетов Foldy в одном проекте должны совпадать.

Сохраните программу ниже как `main.ts` в проекте с ESM и запустите её командой `node main.ts` на Node.js 24 или `bun main.ts`.

## Семь дней и один заказ

Для начала повторим продажи прошлой недели. В примере обе недели начинаются с понедельника. [`Forecast.SeasonalNaive`](https://avytheone.github.io/foldy/ru/docs/reference/forecast/Forecast.SeasonalNaive/) берёт последнее известное значение для каждого дня недели.

![По одному прогнозу на каждый из семи дней. В субботу максимум в 10 пластинок, сумма за неделю — 35.](docs/example.svg)

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Forecast } from "@foldy/forecast"

const units = [2, 4, 3, 4, 7, 8, 5, 4, 3, 3, 4, 6, 10, 5]
const history = Frame.fromRows(units.map((sold, i) => ({ day: i + 1, sold })))

class LastWeek extends Forecast.SeasonalNaive("shop/LastWeek", {
  version: 1, period: 7,
  requires: { day: Schema.Int, sold: Schema.Int },
  time: $ => $.day, value: $ => $.sold,
}) {}

const plan = Effect.gen(function*() {
  const model = yield* LastWeek.fit(history)
  const days = yield* Frame.collect(yield* model.predict({ horizon: 7 }))
  const week = yield* model.total({ horizon: 7 })
  return { daily: days.map(d => d.prediction), total: week.prediction }
})

console.log(JSON.stringify(await Effect.runPromise(plan.pipe(Effect.provide(Frame.local)))))
```

```json
{"daily":[4,3,3,4,6,10,5],"total":35}
```

**Прогноз на субботу — 10 пластинок, на всю неделю — 35.** Для расписания по дням подойдёт `model.predict`, для еженедельной закупки — `model.total`. Если нужен прогнозный интервал для суммы, возьмите границы из `total`. Складывая границы дневных интервалов, вы оцените другую величину.

## Прежде чем полагаться на прогноз

- Здесь `i + 1` подходит, потому что есть данные за каждый день. В рабочих данных сохраните исходные номера дней. При обучении Foldy обнаружит пропуски и повторы, но сквозная перенумерация скроет пропущенный день. Нулевые продажи и отсутствие наблюдения имеют разный смысл.
- На двух неделях видна арифметика метода. Для [проверки на истории](https://avytheone.github.io/foldy/ru/docs/backtesting/) возьмите ряд подлиннее и вызовите [`Forecast.backtest`](https://avytheone.github.io/foldy/ru/docs/reference/forecast/Forecast.backtest/). Если заказываете раз в неделю по воскресеньям, задайте `horizon: 7`, `stride: 7` и выберите воскресенье для первой отсечки.
- При обучении и проверке выбранная история хранится в памяти. Параметр `maxRows` ограничивает число входных строк, а `maxPredictions` — число прогнозов при проверке.

[Общие поля для моделей](https://avytheone.github.io/foldy/ru/docs/examples/forecast/week-11/) · [Уровень, тренд и сезонность](https://avytheone.github.io/foldy/ru/docs/smoothing/) · [Сохранение плана закупки](https://avytheone.github.io/foldy/ru/docs/examples/forecast/next-week/)

## Запуск из исходников

[Клонируйте репозиторий](https://avytheone.github.io/foldy/ru/docs/start/) и выполните в его корне `bun install --frozen-lockfile`.

Программа ниже сравнит девять методов на более длинном ряду.

```sh
bun packages/forecast/examples/backtest.ts
```

[Foldy](https://github.com/avytheone/foldy) · [MIT](https://github.com/avytheone/foldy/blob/main/LICENSE)
