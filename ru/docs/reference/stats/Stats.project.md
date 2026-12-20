# Stats.project

`@foldy/stats` · function

Добавляет координаты по непустому подмножеству обученных главных осей. Выберите разные имена осей, отсутствующие во входе. Тип результата сохраняет выбранные ключи.

```ts
import { Stats } from "@foldy/stats"
```

```text
Stats.project(fit, data, { axes })
data.pipe(Stats.project(fit, { axes }))
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

### Внутри pipe

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats } from "@foldy/stats"

const data = Frame.fromRows([
  { id: 1, x: 1, y: 3 }, { id: 2, x: 2, y: 5 }, { id: 3, x: 3, y: 7 },
])
const fit = await Effect.runPromise(data.pipe(
  Stats.pca({
    columns: $ => ({ a: $.x, b: $.y }), rowOrder: ["id"], axes: ["pc1"],
  }),
  Effect.provide(Frame.local),
))
const other = Frame.fromRows([{ width: 2, length: 5 }])
const result = other.pipe(
  Stats.project(fit, {
    axes: ["pc1"], columns: $ => ({ a: $.width, b: $.length }),
  }),
  Frame.collect, Effect.provide(Frame.local),
)
const rows = await Effect.runPromise(result)
console.log(JSON.stringify(rows.map(r => Number(r.pc1.toFixed(2)))))
```

### Прямой вызов

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats } from "@foldy/stats"

const data = Frame.fromRows([
  { id: 1, x: 1, y: 3 }, { id: 2, x: 2, y: 5 }, { id: 3, x: 3, y: 7 },
])
const fit = await Effect.runPromise(data.pipe(
  Stats.pca({
    columns: $ => ({ a: $.x, b: $.y }), rowOrder: ["id"], axes: ["pc1"],
  }),
  Effect.provide(Frame.local),
))
const other = Frame.fromRows([{ width: 2, length: 5 }])
const result = Stats.project(fit, other, {
  axes: ["pc1"], columns: $ => ({ a: $.width, b: $.length }),
}).pipe(
  Frame.collect, Effect.provide(Frame.local),
)
const rows = await Effect.runPromise(result)
console.log(JSON.stringify(rows.map(r => Number(r.pc1.toFixed(2)))))
```

### Результат обоих вариантов

```json
[0]
```

## Поведение

Используйте исходные выражения или задайте `columns` ровно для всех обученных признаков на новом типе строки. Координата — взвешенная сумма с центрами и масштабами обучения. Отсутствие имени признака в привязке даёт некорректный план.

Применение модели сохраняет входные строки, их ошибки и сервисы. Пустой вход даёт пустой результат. Во время выполнения каждый используемый признак и результат должны быть конечными. Пропуски могут дать `Frame.DataViolation`. Для новых столбцов нужны свободные имена, иначе возможна `Frame.InvalidPlan` или конфликт при исполнении. Перед запуском на Polars проверьте источник и выражения через `Frame.check`.

## TypeScript

Перегрузка 1

```ts
<A extends object, C extends string, K extends string, B extends A, E, R, const Axes extends NonEmpty<NoInfer<K>>>(fit: PcaFit<A, C, K>, input: Frame<B, E, R>, options: { readonly axes: Axes; readonly columns?: never; } & NoCollision<B, Axes>): Frame<Projected<B, Axes[number]>, E, R>
```

Перегрузка 2

```ts
<A extends object, C extends string, K extends string, B extends object, E, R, const Axes extends NonEmpty<NoInfer<K>>>(fit: PcaFit<A, C, K>, input: Frame<B, E, R>, options: { readonly axes: Axes; readonly columns: PcaColumns<NoInfer<B>, NoInfer<C>>; } & NoCollision<B, Axes>): Frame<Projected<B, Axes[number]>, E, R>
```

Перегрузка 3

```ts
<A extends object, C extends string, K extends string, const Axes extends NonEmpty<NoInfer<K>>>(fit: PcaFit<A, C, K>, options: { readonly axes: Axes; readonly columns?: never; }): <B extends A, E, R>(input: Frame<B, E, R> & NoCollision<B, Axes>) => Frame<Projected<B, Axes[number]>, E, R>
```

Перегрузка 4

```ts
<A extends object, C extends string, K extends string, B extends object, const Axes extends NonEmpty<NoInfer<K>>>(fit: PcaFit<A, C, K>, options: { readonly axes: Axes; readonly columns: PcaColumns<B, NoInfer<C>>; }): <E, R>(input: Frame<B, E, R> & NoCollision<B, Axes>) => Frame<Projected<B, Axes[number]>, E, R>
```

Перегрузка 5

```ts
<A extends object, C extends string, K extends string, const Axes extends NonEmpty<NoInfer<K>>, const P extends Readonly<Record<NoInfer<C>, Focus<number>>>>(fit: PcaFit<A, C, K>, options: { readonly axes: Axes; readonly columns: P & Record<Exclude<keyof P, C>, never>; }): <B extends FieldRow<P[keyof P]>, E, R>(input: Frame<B, E, R> & NoCollision<B, Axes>) => Frame<Projected<B, Axes[number]>, E, R>
```

### Типы из сигнатуры

```ts
type NonEmpty<T> = readonly [
    T,
    ...ReadonlyArray<T>
];
```

```ts
type NoCollision<B, Axes extends NonEmpty<string>> = Fresh<B, Axes[number]>;
```

```ts
type PcaColumns<A extends object, C extends string> = Columns<A, C, number>;
```

### Другие пути импорта

- `import type { project } from "@foldy/stats/adapter"` · `typeof project`

## См. также

- [Гистограммы, бутстреп и PCA](/foldy/ru/docs/resampling.md)

[`Stats.pca`](/foldy/ru/docs/reference/stats/Stats.pca.md) · [`PcaFit`](/foldy/ru/docs/reference/stats/PcaFit.md) · [`Scored`](/foldy/ru/docs/reference/stats/Scored.md) · [`Stats.Pca`](/foldy/ru/docs/reference/stats/Stats.Pca-model.md) · [`Frame`](/foldy/ru/docs/reference/frame/Frame.md) · [`Fresh`](/foldy/ru/docs/reference/stats/adapter/Fresh.md) · [`Columns`](/foldy/ru/docs/reference/stats/Columns.md) · [`Focus`](/foldy/ru/docs/reference/stats/adapter/Focus.md) · [`FieldRow`](/foldy/ru/docs/reference/stats/adapter/FieldRow.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/pca.ts#L308)
