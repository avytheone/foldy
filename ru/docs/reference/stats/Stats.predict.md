# Stats.predict

`@foldy/stats` · function

Добавляет предсказанный отклик к каждой строке ленивым преобразованием фрейма. В обеих формах первым идёт `fit`. Литерал `as` станет именем нового столбца.

```ts
import { Stats } from "@foldy/stats"
```

```text
Stats.predict(fit, data, { as })
data.pipe(Stats.predict(fit, { as }))
```

Результат `Frame<Scored<B, N>, E, R>`

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

### Внутри pipe

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type Scored } from "@foldy/stats"

const data = Frame.fromRows([
  { x: 1, y: 3 }, { x: 2, y: 4 },
  { x: 3, y: 6 }, { x: 4, y: 9 },
])
const fit = await Effect.runPromise(data.pipe(
  Stats.ols({ response: $ => $.y, predictors: $ => ({ size: $.x }) }),
  Effect.provide(Frame.local),
))
const next = Frame.fromRows([{ width: 5 }])
type Row = Frame.Row<typeof next>
const scored: Frame<Scored<Row, "expected">> = next.pipe(Stats.predict(fit, {
  as: "expected", predictors: $ => ({ size: $.width }),
}))
const rows = await Effect.runPromise(Frame.collect(scored).pipe(
  Effect.provide(Frame.local),
))
console.log(JSON.stringify(rows.map(r => [r.width, Number(r.expected.toFixed(2))])))
```

### Прямой вызов

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type Scored } from "@foldy/stats"

const data = Frame.fromRows([
  { x: 1, y: 3 }, { x: 2, y: 4 },
  { x: 3, y: 6 }, { x: 4, y: 9 },
])
const fit = await Effect.runPromise(data.pipe(
  Stats.ols({ response: $ => $.y, predictors: $ => ({ size: $.x }) }),
  Effect.provide(Frame.local),
))
const next = Frame.fromRows([{ width: 5 }])
type Row = Frame.Row<typeof next>
const scored: Frame<Scored<Row, "expected">> = Stats.predict(fit, next, {
  as: "expected", predictors: $ => ({ size: $.width }),
})
const rows = await Effect.runPromise(Frame.collect(scored).pipe(
  Effect.provide(Frame.local),
))
console.log(JSON.stringify(rows.map(r => [r.width, Number(r.expected.toFixed(2))])))
```

### Результат обоих вариантов

```json
[[5,10.5]]
```

## Поведение

Используйте исходные выражения на совместимой строке или укажите `predictors` с точными именами всех обученных признаков для другой формы строки. При прямом подборе через `Stats.ols` повторное использование ожидает тип обучающей строки. Новая привязка позволяет опустить отклик.

При повторном использовании пуассоновских признаков сохраняется экспозиция. При новой привязке можно указать новое положительное выражение экспозиции или оставить единицу. Пропущенный признак или замена одной экспозиции даёт некорректный план.

Применение модели сохраняет входные строки, их ошибки и сервисы. Пустой вход даёт пустой результат. Во время выполнения каждый используемый признак и результат должны быть конечными. Пропуски могут дать `Frame.DataViolation`. Для новых столбцов нужны свободные имена, иначе возможна `Frame.InvalidPlan` или конфликт при исполнении. Перед запуском на Polars проверьте источник и выражения через `Frame.check`.

## TypeScript

Перегрузка 1

```ts
<A extends object, K extends string, B extends A, E, R, const N extends string>(fit: RegressionFit<A, K>, input: Frame<B, E, R>, options: Reuse<N> & Fresh<B, N>): Frame<Scored<B, N>, E, R>
```

Перегрузка 2

```ts
<A extends object, K extends string, B extends object, E, R, const N extends string, F extends Family>(fit: RegressionFit<A, K> & { readonly family: F; }, input: Frame<B, E, R>, options: Rebind<NoInfer<B>, NoInfer<K>, N, NoInfer<F>> & Fresh<B, N>): Frame<Scored<B, N>, E, R>
```

Перегрузка 3

```ts
<A extends object, K extends string, const N extends string>(fit: RegressionFit<A, K>, options: Reuse<N>): <B extends A, E, R>(input: Frame<B, E, R> & Fresh<B, N>) => Frame<Scored<B, N>, E, R>
```

Перегрузка 4

```ts
<A extends object, K extends string, B extends object, const N extends string, F extends Family>(fit: RegressionFit<A, K> & { readonly family: F; }, options: Rebind<B, NoInfer<K>, N, NoInfer<F>>): <E, R>(input: Frame<B, E, R> & Fresh<B, N>) => Frame<Scored<B, N>, E, R>
```

Перегрузка 5

```ts
<A extends object, K extends string, const N extends string, F extends Family, const P extends Readonly<Record<NoInfer<K>, Focus<number | null>>>, X extends Focus<number | null> = never>(fit: RegressionFit<A, K> & { readonly family: F; }, options: { readonly as: N; readonly predictors: P & Record<Exclude<keyof P, K>, never>; readonly exposure?: "poisson" extends NoInfer<F> ? X : never; }): <B extends FieldRow<P[keyof P] | X>, E, R>(input: Frame<B, E, R> & Fresh<B, N>) => Frame<Scored<B, N>, E, R>
```

### Типы из сигнатуры

```ts
type Reuse<N extends string> = {
    readonly as: N;
    readonly predictors?: never;
    readonly exposure?: never;
};
```

```ts
type Family = "gaussian" | "binomial" | "poisson";
```

```ts
type Rebind<B extends object, K extends string, N extends string, F extends Family = Family> = {
    readonly as: N;
    readonly predictors: Columns<B, K>;
    readonly exposure?: "poisson" extends F ? Column<B, number> : never;
};
```

### Другие пути импорта

- `import type { predict } from "@foldy/stats/adapter"` · `typeof predict`

## См. также

- [Статистические модели](/foldy/ru/docs/statistical-models.md)

[`Scored`](/foldy/ru/docs/reference/stats/Scored.md) · [`Stats.estimate`](/foldy/ru/docs/reference/stats/Stats.estimate.md) · [`Stats.Ols`](/foldy/ru/docs/reference/stats/Stats.Ols-model.md) · [`Stats.Glm`](/foldy/ru/docs/reference/stats/Stats.Glm-model.md) · [`Stats.project`](/foldy/ru/docs/reference/stats/Stats.project.md) · [`RegressionFit`](/foldy/ru/docs/reference/stats/RegressionFit.md) · [`Frame`](/foldy/ru/docs/reference/frame/Frame.md) · [`Fresh`](/foldy/ru/docs/reference/stats/adapter/Fresh.md) · [`Columns`](/foldy/ru/docs/reference/stats/Columns.md) · [`Column`](/foldy/ru/docs/reference/stats/Column.md) · [`Focus`](/foldy/ru/docs/reference/stats/adapter/Focus.md) · [`FieldRow`](/foldy/ru/docs/reference/stats/adapter/FieldRow.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/prediction.ts#L70)
