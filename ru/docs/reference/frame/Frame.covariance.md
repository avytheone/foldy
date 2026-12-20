# Frame.covariance

`@foldy/frame` · function

Измеряет совместное изменение по произведениям отклонений от средних с учётом выбранного числа степеней свободы.

```ts
import { Frame } from "@foldy/frame"
```

```text
Frame.covariance($.x, $.y)
```

Результат `Frame.Expr<number | null, "group">`

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const data = Frame.fromRows([
  { x: 0, y: 1 }, { x: 4, y: 3 }, { x: null, y: 7 },
])
const plan = data.pipe(Frame.summarize($ => ({
  result: Frame.covariance($.x, $.y),
})))

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Результат

```json
[{"result":4}]
```

## Поведение

Участвуют полные пары. Пропуск с любой стороны исключает пару из обоих средних. Если полных пар нет, результат равен `null`. Неконечное участвующее число вызывает `Frame.DataViolation`. Это групповые выражения. Для работы с результатом как со строкой добавьте проекцию после сводки.

По умолчанию `ddof` равен 1. Для генеральной совокупности задайте 0. При `n` известных наблюдениях делитель равен `n - ddof`. При `n ≤ ddof` результат равен `null`. Отрицательный, дробный или небезопасный `ddof` даёт `Frame.InvalidPlan` ещё до чтения.

## TypeScript

```ts
(x: Expr<Measurement>, y: Expr<Measurement>, { ddof }?: VarianceOptions): Expr<Numeric, "group">
```

### Типы из сигнатуры

```ts
type Measurement = Numeric | undefined;
```

```ts
type Numeric = number | null;
```

### Другие пути импорта

- `import type { covariance } from "@foldy/frame/adapter"` · `typeof covariance`

## См. также

- [Группы и квантили](/foldy/ru/docs/aggregation.md)

[`Frame.summarize`](/foldy/ru/docs/reference/frame/Frame.summarize.md) · [`Frame.correlation`](/foldy/ru/docs/reference/frame/Frame.correlation.md) · [`Frame.VarianceOptions`](/foldy/ru/docs/reference/frame/Frame.VarianceOptions.md) · [`Stats.covarianceMatrix`](/foldy/ru/docs/reference/stats/Stats.covarianceMatrix.md) · [`Frame.Expr`](/foldy/ru/docs/reference/frame/Frame.Expr.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/agg.ts#L72)
