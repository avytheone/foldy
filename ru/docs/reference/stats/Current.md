# Current

`@foldy/stats` · type

Тип требования Effect для модели, выбранной приложением. Предоставьте ключ `Current` конкретного класса через `Effect.provideService` или Layer. Значение доступно через `yield* Model.Current`. Обучение не меняет глобальное состояние.

```ts
import type { Current } from "@foldy/stats"
```

## TypeScript

```ts
interface Current<M> {
    readonly [current]: M;
}
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Stats } from "@foldy/stats"
import type { Current } from "@foldy/stats"
import type { Definition } from "@foldy/stats/adapter"

const data = Frame.fromRows([
  { x: 1, y: 3 }, { x: 2, y: 4 },
  { x: 3, y: 6 }, { x: 4, y: 9 },
])
class Cost extends Stats.Ols("lab/Cost", {
  version: 1, requires: { x: Schema.Number }, trainOnly: { y: Schema.Number },
  predictors: $ => ({ size: $.x }), response: $ => $.y,
}) {}

type Model = typeof Cost.Fitted.Type
const train: Definition<Frame.Row<typeof data>, Model> = Cost
const choose: Effect.Effect<Model, never, Current<Model>> = Cost.Current
const read = Effect.gen(function* () {
  const instance = yield* train.fit(data)
  const active = yield* choose.pipe(Effect.provideService(Cost.Current, instance))
  return active === instance
})
console.log(JSON.stringify(await Effect.runPromise(read.pipe(
  Effect.provide(Frame.local),
))))
```

Результат

```json
true
```

## Поведение

Ключ сервиса содержит вид модели, идентификатор и версию. Он может совпасть у двух объявлений, даже если их селекторы вычисляют разные величины. При смене единиц или целевой переменной измените версию. Для сравнения вызывайте методы самих обученных моделей.

Вызов `model.predict(data)` у обученной модели даёт ленивый фрейм с новым столбцом. По умолчанию `as` равно `"prediction"`. Вызов `Model.predict(data)` у класса возвращает Effect, который выбирает модель через `Model.Current`. Оба вызова оставляют чтение строк на потом.

## См. также

- [Статистические модели](/foldy/ru/docs/statistical-models.md)

[`ModelDefinition`](/foldy/ru/docs/reference/stats/ModelDefinition.md) · [`Stats.fit`](/foldy/ru/docs/reference/stats/Stats.fit.md) · [`NamedOls`](/foldy/ru/docs/reference/stats/NamedOls.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/internal/declaration.ts#L11)
