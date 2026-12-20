# FittedForecast

`@foldy/forecast` · type

Готовая модель с полями `n`, `lastTime`, `step`, `residualStdError` и параметрами метода. Для её Effect прогноза и суммы не нужны обучающие данные или исполнитель. Неверный горизонт или уровень дают `StatsError`.

```ts
import type { FittedForecast } from "@foldy/forecast"
```

## TypeScript

```ts
interface FittedForecast<I extends string, V extends number, K extends Method> extends Trained {
    readonly [owner]: Identity<I, V>;
    readonly parameters: Extract<Parameters, {
        readonly method: K;
    }>;
    readonly predict: (options: PredictOptions) => Effect.Effect<Frame<Prediction>, StatsError>;
    readonly total: (options: PredictOptions) => Effect.Effect<ForecastTotal, StatsError>;
}
```

```ts
n: number
lastTime: number
step: number
residualStdError: number | null
```

- [`FittedForecast.n`](/foldy/ru/docs/reference/forecast/FittedForecast/#member-n) — Длина переданного модели обучающего ряда. Для оценки уровня и разброса `Forecast.MovingAverage` использует только последние `parameters.window` строк.
- [`FittedForecast.lastTime`](/foldy/ru/docs/reference/forecast/FittedForecast/#member-lastTime) — Ключ времени последней обучающей строки. Первый прогноз относится к следующему шагу.
- [`FittedForecast.step`](/foldy/ru/docs/reference/forecast/FittedForecast/#member-step) — Разность соседних ключей времени. Для подписи прогноза используйте те же единицы.
- [`FittedForecast.parameters`](/foldy/ru/docs/reference/forecast/FittedForecast/#member-parameters) — Состояние, необходимое для продолжения ряда. Чтобы прочитать уровень, цикл или историю ARIMA, уточните вариант по `parameters.method`.
- [`FittedForecast.residualStdError`](/foldy/ru/docs/reference/forecast/FittedForecast/#member-residualStdError) — Оценка масштаба ошибок при обучении. Если для оценки не осталось степеней свободы, равна `null`. Точечный прогноз по-прежнему возможен.
- [`FittedForecast.predict`](/foldy/ru/docs/reference/forecast/FittedForecast/#member-predict) — Строит прогноз по этой модели без повторного чтения ряда. Укажите целый положительный `horizon`, затем прочитайте локальный фрейм. Если оценить неопределённость нельзя, границы прогнозного интервала могут быть равны `null`.
- [`FittedForecast.total`](/foldy/ru/docs/reference/forecast/FittedForecast/#member-total) — Оценивает итог за горизонт по этой модели. Неопределённость учитывает зависимость между шагами. Берите границы интервала для итога. При сложении границ отдельных интервалов теряется связь между ошибками.

### Типы из сигнатуры

```ts
interface Trained extends Estimate {
    readonly n: number;
    readonly lastTime: number;
    readonly step: number;
}
```

```ts
interface Estimate {
    readonly parameters: Parameters;
    readonly residualStdError: number | null;
}
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Forecast, type FittedForecast, type Prediction, type PredictOptions } from "@foldy/forecast"

const daily = Forecast.series({
  requires: { day: Schema.Number, units: Schema.Number },
  time: $ => $.day, value: $ => $.units,
})
const data = Frame.fromRows(
  [2, 4, 3, 5, 4, 6].map((units, i) => ({ day: i + 1, units })),
)
class Demand extends Forecast.Naive("lab/Demand", {
  ...daily, version: 1,
}) {}

const read = Effect.gen(function* () {
  const model: FittedForecast<"lab/Demand", 1, "naive"> = yield* Demand.fit(data)
  const options: PredictOptions = { horizon: 2, confidence: 0.9 }
  const future = yield* model.predict(options)
  const rows: readonly Prediction[] = yield* Frame.collect(future)
  const total = yield* model.total(options)
  return { daily: rows.map(p => [p.time, p.horizon, p.prediction]), sum: total.prediction }
})
const result = await Effect.runPromise(read.pipe(Effect.provide(Frame.local)))
console.log(JSON.stringify(result))
```

Результат

```json
{"daily":[[7,1,6],[8,2,6]],"sum":12}
```

## Поведение

Выполните `yield* model.predict({ horizon })` для локального фрейма, затем прочитайте его через `Frame.collect` и `Frame.local`. Вызов `yield* model.total({ horizon })` даёт сумму с собственным интервалом. Статическим методам класса также нужен сервис `Current` этого класса.

Для интервалов предполагаются независимые нормальные инновации с постоянной дисперсией. Если масштаб ошибок оценить нельзя, `stdError`, `lower` и `upper` равны `null`. При нулевом масштабе границы совпадают. Прогнозы не округляются и не обрезаются.

## См. также

- [Сколько копий Relay заказать?](/foldy/ru/docs/forecast.md)

[`Forecast.fit`](/foldy/ru/docs/reference/forecast/Forecast.fit.md) · [`ForecastModel`](/foldy/ru/docs/reference/forecast/ForecastModel.md) · [`Parameters`](/foldy/ru/docs/reference/forecast/Parameters.md) · [`Prediction`](/foldy/ru/docs/reference/forecast/Prediction.md) · [`ForecastTotal`](/foldy/ru/docs/reference/forecast/ForecastTotal.md) · [`PredictOptions`](/foldy/ru/docs/reference/forecast/PredictOptions.md) · [`Method`](/foldy/ru/docs/reference/forecast/Method.md) · [`Identity`](/foldy/ru/docs/reference/stats/adapter/Identity.md) · [`Frame`](/foldy/ru/docs/reference/frame/Frame.md) · [`StatsError`](/foldy/ru/docs/reference/stats/StatsError.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/forecast/src/models.ts#L14)
