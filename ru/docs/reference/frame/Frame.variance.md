# Frame.variance

`@foldy/frame` · function

Измеряет разброс суммой квадратов отклонений от среднего, делённой на число степеней свободы. Единицы измерения возводятся в квадрат.

```ts
import { Frame } from "@foldy/frame"
```

```text
Frame.variance($.x)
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
  result: Frame.variance($.x),
})))

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Результат

```json
[{"result":8}]
```

## Поведение

По умолчанию `ddof` равен 1. Для генеральной совокупности задайте 0. При `n` известных наблюдениях делитель равен `n - ddof`. При `n ≤ ddof` результат равен `null`. Отрицательный, дробный или небезопасный `ddof` даёт `Frame.InvalidPlan` ещё до чтения.

Ноль участвует в расчёте. Пропущенные поля, `null` и `undefined` исключаются. Если известных наблюдений нет, в том числе на пустом входе, результат равен `null`. Неконечное участвующее число даёт `Frame.DataViolation` с правилом `non-finite-aggregate-input`.

## TypeScript

```ts
(value: Expr<Measurement>, { ddof }?: VarianceOptions): Expr<Numeric, "group">
```

### Типы из сигнатуры

```ts
type Measurement = Numeric | undefined;
```

```ts
type Numeric = number | null;
```

### Другие пути импорта

- `import type { variance } from "@foldy/frame/adapter"` · `typeof variance`

## Диагностика

- [`non-finite-aggregate-input`](/foldy/ru/docs/troubleshooting/#non-finite-aggregate-input) — В агрегат, требующий конечных чисел, попали NaN или бесконечность. Проверьте участвующие ячейки и расчёт признаков.

## См. также

- [Группы и квантили](/foldy/ru/docs/aggregation.md)

[`Frame.summarize`](/foldy/ru/docs/reference/frame/Frame.summarize.md) · [`Frame.stdDev`](/foldy/ru/docs/reference/frame/Frame.stdDev.md) · [`Frame.VarianceOptions`](/foldy/ru/docs/reference/frame/Frame.VarianceOptions.md) · [`Frame.Expr`](/foldy/ru/docs/reference/frame/Frame.Expr.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/agg.ts#L62)
