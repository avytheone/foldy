# Influence

`@foldy/stats` · type

Остаток равен разности наблюдения и оценки. Рычаг характеризует положение в пространстве признаков. При рычаге около единицы внутренне стьюдентизированный остаток, остаток при исключении строки `pressResidual` и расстояние Кука могут быть `null`. При нулевой остаточной дисперсии также не определены стьюдентизация и расстояние Кука.

```ts
import type { Influence } from "@foldy/stats"
```

## TypeScript

```ts
interface Influence<Id extends Category> {
    readonly key: Id;
    readonly fitted: number;
    readonly residual: number;
    readonly leverage: number;
    readonly studentized: number | null;
    readonly pressResidual: number | null;
    readonly cooksDistance: number | null;
}
```

- [`Influence.key`](/foldy/ru/docs/reference/stats/Influence/#member-key) — Идентификатор полного наблюдения. Должен быть уникален среди оставшихся строк.
- [`Influence.fitted`](/foldy/ru/docs/reference/stats/Influence/#member-fitted) — Расчётное значение отклика по всем полным обучающим наблюдениям, включая данное.
- [`Influence.residual`](/foldy/ru/docs/reference/stats/Influence/#member-residual) — Наблюдавшийся отклик минус `fitted`. Положительный остаток означает заниженную оценку.
- [`Influence.leverage`](/foldy/ru/docs/reference/stats/Influence/#member-leverage) — Диагональный элемент проекционной матрицы в пределах от 0 до 1. Большое значение указывает на необычное сочетание признаков.
- [`Influence.studentized`](/foldy/ru/docs/reference/stats/Influence/#member-studentized) — Внутренне стьюдентизированный остаток с оценкой разброса по полной модели и поправкой `√(1 − leverage)`. Равен `null` при нулевом разбросе или рычаге, близком к единице.
- [`Influence.pressResidual`](/foldy/ru/docs/reference/stats/Influence/#member-pressResidual) — Ошибка при исключении строки из обучения, `residual / (1 − leverage)`. Недоступна при рычаге вблизи единицы. Сравните с обычным остатком, чтобы оценить влияние строки на её собственный прогноз.
- [`Influence.cooksDistance`](/foldy/ru/docs/reference/stats/Influence/#member-cooksDistance) — Мера влияния на предсказания, учитывающая и остаток, и рычаг. Без стьюдентизированного остатка равна `null`. Прежде чем исключать строку с большим значением, выясните его причину.

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import {
  Stats, type OlsInfluence, type InfluenceOptions, type Influence,
} from "@foldy/stats"

const data = Frame.fromRows([
  { x: 1, y: 3 }, { x: 2, y: 4 },
  { x: 3, y: 6 }, { x: 4, y: 9 },
])
type Row = Frame.Row<typeof data>
const options: InfluenceOptions<Row, "size", number> = {
  key: $ => $.x, response: $ => $.y,
  predictors: $ => ({ size: $.x }),
}
const read = data.pipe(
  Stats.olsInfluence(options),
  Effect.provide(Frame.local),
)
const result: OlsInfluence<Row, "size", number> = await Effect.runPromise(read)
console.log(JSON.stringify(
  (await Effect.runPromise(Frame.collect(result.diagnostics).pipe(
    Effect.provide(Frame.local),
  ))).map((row: Influence<number>) => [row.key, Number(row.leverage.toFixed(1))])
))
```

Результат

```json
[[1,0.7],[2,0.3],[3,0.3],[4,0.7]]
```

## См. также

- [Какая неделя изменила прогноз?](/foldy/ru/docs/diagnostics.md)

[`Stats.olsInfluence`](/foldy/ru/docs/reference/stats/Stats.olsInfluence.md) · [`OlsInfluence`](/foldy/ru/docs/reference/stats/OlsInfluence.md) · [`Category`](/foldy/ru/docs/reference/stats/Category.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/influence.ts#L16)
