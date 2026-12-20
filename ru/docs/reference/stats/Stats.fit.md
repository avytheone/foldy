# Stats.fit

`@foldy/stats` · function

Вызывает метод `fit` объявления напрямую или в конвейере фрейма. Объявление задаёт тип обучающей строки и выводимый тип модели.

```ts
import { Stats } from "@foldy/stats"
```

```text
Stats.fit(data, Model)
data.pipe(Stats.fit(Model))
Model.fit(data)
```

Результат `Analysis<M, E, R>`

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

### Внутри pipe

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Stats } from "@foldy/stats"

const data = Frame.fromRows([
  { x: 1, y: 3 }, { x: 2, y: 4 },
  { x: 3, y: 6 }, { x: 4, y: 9 },
])
class Cost extends Stats.Ols("lab/Cost", {
  version: 1, requires: { x: Schema.Number }, trainOnly: { y: Schema.Number },
  predictors: $ => ({ size: $.x }), response: $ => $.y,
}) {}

const read = Effect.gen(function* () {
  const model = yield* data.pipe(Stats.fit(Cost))
  const next = Frame.fromRows([{ x: 5 }])
  const plan = yield* Cost.predict(next).pipe(
    Effect.provideService(Cost.Current, model),
  )
  const rows = yield* Frame.collect(plan)
  return rows.map(row => Number(row.prediction.toFixed(2)))
})
console.log(JSON.stringify(await Effect.runPromise(read.pipe(
  Effect.provide(Frame.local),
))))
```

### Прямой вызов

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Stats } from "@foldy/stats"

const data = Frame.fromRows([
  { x: 1, y: 3 }, { x: 2, y: 4 },
  { x: 3, y: 6 }, { x: 4, y: 9 },
])
class Cost extends Stats.Ols("lab/Cost", {
  version: 1, requires: { x: Schema.Number }, trainOnly: { y: Schema.Number },
  predictors: $ => ({ size: $.x }), response: $ => $.y,
}) {}

const read = Effect.gen(function* () {
  const model = yield* Stats.fit(data, Cost)
  const next = Frame.fromRows([{ x: 5 }])
  const plan = yield* Cost.predict(next).pipe(
    Effect.provideService(Cost.Current, model),
  )
  const rows = yield* Frame.collect(plan)
  return rows.map(row => Number(row.prediction.toFixed(2)))
})
console.log(JSON.stringify(await Effect.runPromise(read.pipe(
  Effect.provide(Frame.local),
))))
```

### Результат обоих вариантов

```json
[10.5]
```

## Поведение

Вызов `Model.fit(frame)` возвращает Analysis. Каждый запуск читает фрейм через его исполнитель и обучает модель в памяти. Поле `Model.Fitted` — кодек Schema. Обращение к нему синхронно подготавливает формулу и при неверных настройках может выбросить исключение. При обучении ошибки подготовки попадают в Effect.

Минимум строк, пропуски и ошибки подбора определяет объявление. Обучение не устанавливает результат как `Current`. Передайте значение явно или предоставьте соответствующий сервис.

## TypeScript

Перегрузка 1

```ts
<A extends object, M>(definition: Definition<A, M>): <E, R>(frame: Frame<A, E, R>) => Analysis<M, E, R>
```

Перегрузка 2

```ts
<A extends object, M, E, R>(frame: Frame<A, E, R>, definition: Definition<A, M>): Analysis<M, E, R>
```

## См. также

- [Обучить, сохранить и загрузить модель](/foldy/ru/docs/fit-and-save.md)

[`ModelDefinition`](/foldy/ru/docs/reference/stats/ModelDefinition.md) · [`Definition`](/foldy/ru/docs/reference/stats/adapter/Definition.md) · [`Stats.Ols`](/foldy/ru/docs/reference/stats/Stats.Ols-model.md) · [`Stats.Pca`](/foldy/ru/docs/reference/stats/Stats.Pca-model.md) · [`Forecast.series`](/foldy/ru/docs/reference/forecast/Forecast.series.md) · [`Frame`](/foldy/ru/docs/reference/frame/Frame.md) · [`Analysis`](/foldy/ru/docs/reference/stats/Analysis.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/models.ts#L17)
