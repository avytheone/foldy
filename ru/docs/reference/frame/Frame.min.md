# Frame.min

`@foldy/frame` · function

Находит наименьшее известное значение в группе.

```ts
import { Frame } from "@foldy/frame"
```

```text
Frame.min($.x)
```

Результат `Frame.Expr<Exclude<A, undefined> | null, "group">`

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const data = Frame.fromRows([
  { x: 0, y: 1 }, { x: 4, y: 3 }, { x: null, y: 7 },
])
const plan = data.pipe(Frame.summarize($ => ({
  result: Frame.min($.x),
})))

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Результат

```json
[{"result":0}]
```

## Поведение

Тип результата включает тип сравнимого значения и `null`. Пропуски не участвуют. Пустой вход и одни пропуски дают `null`. Значение `NaN` нарушает порядок и приводит к `Frame.DataViolation` с правилом `unordered-aggregate-input`.

## TypeScript

```ts
<A extends Ordered | null | undefined>(value: Expr<A>): Expr<Exclude<A, undefined> | null, "group">
```

### Типы из сигнатуры

```ts
type Ordered = number | bigint | string;
```

### Другие пути импорта

- `import type { min } from "@foldy/frame/adapter"` · `typeof min`

## Диагностика

- [`unordered-aggregate-input`](/foldy/ru/docs/troubleshooting/#unordered-aggregate-input) — При агрегировании с упорядочением встретилось NaN. Проверьте значения до поиска экстремумов или квантилей.

## См. также

- [Группы и квантили](/foldy/ru/docs/aggregation.md)

[`Frame.summarize`](/foldy/ru/docs/reference/frame/Frame.summarize.md) · [`Frame.max`](/foldy/ru/docs/reference/frame/Frame.max.md) · [`Frame.quantile`](/foldy/ru/docs/reference/frame/Frame.quantile.md) · [`Frame.Expr`](/foldy/ru/docs/reference/frame/Frame.Expr.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/agg.ts#L84)
