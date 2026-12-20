# Frame.stdDev

`@foldy/frame` · function

Возвращает квадратный корень дисперсии в единицах исходных значений.

```ts
import { Frame } from "@foldy/frame"
```

```text
Frame.stdDev($.x, { ddof: 0 })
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
  result: Frame.stdDev($.x, { ddof: 0 }),
})))

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Результат

```json
[{"result":2}]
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

- `import type { stdDev } from "@foldy/frame/adapter"` · `typeof stdDev`

## Диагностика

- [`non-finite-aggregate-input`](/foldy/ru/docs/troubleshooting/#non-finite-aggregate-input) — В агрегат, требующий конечных чисел, попали NaN или бесконечность. Проверьте участвующие ячейки и расчёт признаков.

## См. также

- [Группы и квантили](/foldy/ru/docs/aggregation.md)

- [Кабина на месте полки](/foldy/ru/docs/examples/stats/pilot.md)

[`Frame.summarize`](/foldy/ru/docs/reference/frame/Frame.summarize.md) · [`Frame.variance`](/foldy/ru/docs/reference/frame/Frame.variance.md) · [`Frame.VarianceOptions`](/foldy/ru/docs/reference/frame/Frame.VarianceOptions.md) · [`Frame.Expr`](/foldy/ru/docs/reference/frame/Frame.Expr.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/agg.ts#L67)
