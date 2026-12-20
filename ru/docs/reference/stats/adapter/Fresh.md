# Fresh

`@foldy/stats/adapter` · type

Проверка типов, пересекаемая с аргументом применения модели. Если имя результата уже встречается в любом варианте объединения входных строк, получается `never`, иначе `unknown`. Сохраняйте имена литеральными.

```ts
import type { Fresh } from "@foldy/stats/adapter"
```

## TypeScript

```ts
type Fresh<A, N extends string> = Extract<N, NoInfer<RowKeys<A>>> extends never ? unknown : never;
```

### Типы из сигнатуры

```ts
type RowKeys<A> = A extends unknown ? keyof A : never;
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats } from "@foldy/stats"
import type { Fresh } from "@foldy/stats/adapter"

const data = Frame.fromRows([
  { x: 1, y: 3 }, { x: 2, y: 4 },
  { x: 3, y: 6 }, { x: 4, y: 9 },
])
const fit = await Effect.runPromise(data.pipe(
  Stats.ols({ response: $ => $.y, predictors: $ => ({ size: $.x }) }), Effect.provide(Frame.local),
))
function score<A extends { width: number }>(rows: Frame<A> & Fresh<A, "score">) {
  const predict = Stats.predict(fit, {
    as: "score", predictors: ($: Frame.Fields<{ width: number }>) => ({ size: $.width }),
  })
  return predict(rows)
}
const plan = score(Frame.fromRows([{ width: 5 }]))
const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
const rows = await Effect.runPromise(read)
console.log(JSON.stringify(rows.map(r => r.score.toFixed(2))))
```

Результат

```json
["10.50"]
```

## См. также

- [Статистические модели](/foldy/ru/docs/statistical-models.md)

[`Stats.predict`](/foldy/ru/docs/reference/stats/Stats.predict.md) · [`Stats.project`](/foldy/ru/docs/reference/stats/Stats.project.md) · [`Scored`](/foldy/ru/docs/reference/stats/Scored.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/internal/sample.ts#L25)
