# Definition

`@foldy/stats/adapter` · type

Минимальный протокол обучения. Принимает фрейм обучающих строк `A` и сохраняет его ошибки и сервисы в `Analysis<M, E, R>`. Адаптер с таким интерфейсом подходит для `Stats.fit`.

```ts
import type { Definition } from "@foldy/stats/adapter"
```

## TypeScript

```ts
interface Definition<A extends object, M> {
    readonly fit: <E, R>(frame: Frame<A, E, R>) => Analysis<M, E, R>;
}
```

- [`Definition.fit`](/foldy/ru/docs/reference/stats/adapter/Definition/#member-fit) — Каждый запуск читает обучающий фрейм и возвращает отдельную обученную модель. Нужны сервисы источника и `Frame.Executor`. При обучении возможна ошибка `StatsError`. Выбор модели для `Current` остаётся за приложением.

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

## См. также

- [Статистические модели](/foldy/ru/docs/statistical-models.md)

[`Stats.fit`](/foldy/ru/docs/reference/stats/Stats.fit.md) · [`ModelDefinition`](/foldy/ru/docs/reference/stats/ModelDefinition.md) · [`Analysis`](/foldy/ru/docs/reference/stats/Analysis.md) · [`Frame`](/foldy/ru/docs/reference/frame/Frame.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/internal/declaration.ts#L13)
