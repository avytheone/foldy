# Frame.correlation

`@foldy/frame` · function

Вычисляет коэффициент корреляции Пирсона по полным парам. Для проверки гипотезы или ранговой корреляции есть `Stats.correlation`.

```ts
import { Frame } from "@foldy/frame"
```

```text
Frame.correlation($.x, $.y)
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
  result: Frame.correlation($.x, $.y),
})))

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Результат

```json
[{"result":1}]
```

## Поведение

Участвуют полные пары. Пропуск с любой стороны исключает пару из обоих средних. Если полных пар нет, результат равен `null`. Неконечное участвующее число вызывает `Frame.DataViolation`. Это групповые выражения. Для работы с результатом как со строкой добавьте проекцию после сводки.

Меньше двух пар или нулевой разброс с любой стороны дают `null`. Для двух пар с разными значениями по обеим осям модуль корреляции всегда равен единице. Пример показывает этот крайний случай.

## TypeScript

```ts
(x: Expr<Measurement>, y: Expr<Measurement>): Expr<Numeric, "group">
```

### Типы из сигнатуры

```ts
type Measurement = Numeric | undefined;
```

```ts
type Numeric = number | null;
```

### Другие пути импорта

- `import type { correlation } from "@foldy/frame/adapter"` · `typeof correlation`

## См. также

- [Группы и квантили](/foldy/ru/docs/aggregation.md)

[`Frame.summarize`](/foldy/ru/docs/reference/frame/Frame.summarize.md) · [`Frame.covariance`](/foldy/ru/docs/reference/frame/Frame.covariance.md) · [`Stats.correlation`](/foldy/ru/docs/reference/stats/Stats.correlation.md) · [`Frame.Expr`](/foldy/ru/docs/reference/frame/Frame.Expr.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/agg.ts#L79)
