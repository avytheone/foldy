# Forecast.fit

`@foldy/forecast` · function

Обучает независимую модель прогноза по объявлению класса. Модель задаёт тип строки и тип параметров метода. Прогноз доступен и после закрытия источника.

```ts
import { Forecast } from "@foldy/forecast"
```

```text
Forecast.fit(data, Demand)
data.pipe(Forecast.fit(Demand))
Demand.fit(data)
```

Результат `Analysis<M, E, R>`

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

### Внутри pipe

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Forecast, type ForecastTotal } from "@foldy/forecast"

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
  const model = yield* data.pipe(Forecast.fit(Demand))
  const Json = Schema.fromJsonString(Demand.Fitted)
  const encoded = yield* Schema.encodeEffect(Json)(model)
  const restored = yield* Schema.decodeUnknownEffect(Json)(encoded)
  const total: ForecastTotal = yield* Demand.total({ horizon: 2 }).pipe(
    Effect.provideService(Demand.Current, restored),
  )
  return [restored.parameters.method, total.startTime, total.endTime, total.prediction]
})
const result = await Effect.runPromise(read.pipe(Effect.provide(Frame.local)))
console.log(JSON.stringify(result))
```

### Прямой вызов

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Forecast, type ForecastTotal } from "@foldy/forecast"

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
  const model = yield* Forecast.fit(data, Demand)
  const Json = Schema.fromJsonString(Demand.Fitted)
  const encoded = yield* Schema.encodeEffect(Json)(model)
  const restored = yield* Schema.decodeUnknownEffect(Json)(encoded)
  const total: ForecastTotal = yield* Demand.total({ horizon: 2 }).pipe(
    Effect.provideService(Demand.Current, restored),
  )
  return [restored.parameters.method, total.startTime, total.endTime, total.prediction]
})
const result = await Effect.runPromise(read.pipe(Effect.provide(Frame.local)))
console.log(JSON.stringify(result))
```

### Результат обоих вариантов

```json
["naive",7,8,12]
```

## Поведение

Поле `requires` перечисляет декодированные столбцы. Выберите конечные числа `time` и `value` оптиками или выражениями. Обучение сортирует по времени и требует уникальные ключи с положительным конечным шагом `step`, по умолчанию 1. Пропуски, дубликаты и разрывы дают `InvalidObservation`.

При обучении исполнитель фрейма читает проекцию, выбранная история хранится в памяти. Без `maxRows` верхней границы нет, превышение лимита даёт `Frame.OutputLimitExceeded`. Пустая или короткая история даёт `InsufficientData`. Ошибки и требования источника сохраняются.

Обучение не меняет `Demand.Current`. Для записи и чтения состояния через JSON используйте `Schema.fromJsonString(Demand.Fitted)`. Принимающему коду нужно согласованное объявление.

Выполните `yield* model.predict({ horizon })` для локального фрейма, затем прочитайте его через `Frame.collect` и `Frame.local`. Вызов `yield* model.total({ horizon })` даёт сумму с собственным интервалом. Статическим методам класса также нужен сервис `Current` этого класса.

## TypeScript

Перегрузка 1

```ts
<A extends object, M extends Trained>(model: Trainable<A, M>): <E, R>(frame: Frame<A, E, R>) => Analysis<M, E, R>
```

Перегрузка 2

```ts
<A extends object, M extends Trained, E, R>(frame: Frame<A, E, R>, model: Trainable<A, M>): Analysis<M, E, R>
```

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

```ts
interface Trainable<A extends object, M extends Trained> {
    readonly fit: <E, R>(frame: Frame<A, E, R>) => Analysis<M, E, R>;
}
```

## См. также

- [Сколько копий Relay заказать?](/foldy/ru/docs/forecast.md)

- [Ограничить историю 70-м днём](/foldy/ru/docs/examples/forecast/week-11.md)
- [Найти недельный ритм в ошибках прогноза](/foldy/ru/docs/examples/forecast/changes.md)

[`FitMethod`](/foldy/ru/docs/reference/forecast/FitMethod.md) · [`ForecastModel`](/foldy/ru/docs/reference/forecast/ForecastModel.md) · [`FittedForecast`](/foldy/ru/docs/reference/forecast/FittedForecast.md) · [`ForecastSnapshot`](/foldy/ru/docs/reference/forecast/ForecastSnapshot.md) · [`Analysis`](/foldy/ru/docs/reference/stats/Analysis.md) · [`Parameters`](/foldy/ru/docs/reference/forecast/Parameters.md) · [`Frame`](/foldy/ru/docs/reference/frame/Frame.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/forecast/src/index.ts#L27)
