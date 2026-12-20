# Stats.pca

`@foldy/stats` · function

Стандартизирует именованные признаки и находит главные оси их корреляционной матрицы. Поле `columns` задаёт имена признаков, `axes` — ключи результата.

```ts
import { Stats } from "@foldy/stats"
```

```text
Stats.pca(data, options)
data.pipe(Stats.pca(options))
```

Результат `Analysis<PcaFit<A, C, K>, E, R>`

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
console.log(JSON.stringify(Number(fit.axes.pc1.eigenvalue.toFixed(2))))
```

### Прямой вызов

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats } from "@foldy/stats"

const data = Frame.fromRows([
  { id: 1, x: 1, y: 3 }, { id: 2, x: 2, y: 5 }, { id: 3, x: 3, y: 7 },
])
const fit = await Effect.runPromise(Stats.pca(data, {
  columns: $ => ({ a: $.x, b: $.y }), rowOrder: ["id"], axes: ["pc1"],
}).pipe(
  Effect.provide(Frame.local),
))
console.log(JSON.stringify(Number(fit.axes.pc1.eigenvalue.toFixed(2))))
```

### Результат обоих вариантов

```json
2
```

## Поведение

Непустой кортеж ключей `rowOrder` должен однозначно задавать каждую строку обучения. Повторы, пропуски ключей, неконечные или пропущенные признаки дают `InvalidObservation`. Автоматического исключения строк нет. Нужно хотя бы две строки и больше, чем `scale.ddof`. Постоянный признак даёт `ConstantSample`.

Укажите разные непустые имена `axes` в порядке убывания собственного значения. Осей должно быть не больше, чем признаков. Стандартизация по умолчанию использует `ddof: 1`. Знак оси выбирается так, чтобы первая нагрузка с модулем выше допуска была положительной. Допуск лежит в [0, 1), по умолчанию 1e-8.

Исполнитель читает проекцию, затем сортировка и подбор проходят в памяти. Предел `maxRows` ограничивает вход, по умолчанию ограничения нет. При неустойчивом разложении возможны `NumericRange` или `NoConvergence`.

## TypeScript

Перегрузка 1

```ts
<A extends object, const C extends string, const K extends string>(options: PcaInput<A, C, K>): <E, R>(input: Frame<A, E, R>) => Analysis<PcaFit<A, C, K>, E, R>
```

Перегрузка 2

```ts
<const C extends Readonly<Record<string, Focus<number>>>, const O extends string | Focus<Ordered>, const K extends string>(options: Omit<PcaOptions<object, string, K>, "columns" | "rowOrder"> & { readonly columns: C; readonly rowOrder: NonEmpty<O>; }): <A extends FieldRow<C[keyof C] | O> & Record<Extract<O, string>, Ordered>, E, R>(input: Frame<A, E, R>) => Analysis<PcaFit<A, keyof C & string, K>, E, R>
```

Перегрузка 3

```ts
<A extends object, E, R, const C extends string, const K extends string>(input: Frame<A, E, R>, options: PcaInput<NoInfer<A>, C, K>): Analysis<PcaFit<A, C, K>, E, R>
```

### Типы из сигнатуры

```ts
type Ordered = string | number | bigint | boolean;
```

```ts
type NonEmpty<T> = readonly [
    T,
    ...ReadonlyArray<T>
];
```

## См. также

- [Гистограммы, бутстреп и PCA](/foldy/ru/docs/resampling.md)

[`PcaOptions`](/foldy/ru/docs/reference/stats/PcaOptions.md) · [`PcaFit`](/foldy/ru/docs/reference/stats/PcaFit.md) · [`Stats.Pca`](/foldy/ru/docs/reference/stats/Stats.Pca-model.md) · [`Stats.project`](/foldy/ru/docs/reference/stats/Stats.project.md) · [`Analysis`](/foldy/ru/docs/reference/stats/Analysis.md) · [`PcaInput`](/foldy/ru/docs/reference/stats/adapter/PcaInput.md) · [`Frame`](/foldy/ru/docs/reference/frame/Frame.md) · [`Focus`](/foldy/ru/docs/reference/stats/adapter/Focus.md) · [`FieldRow`](/foldy/ru/docs/reference/stats/adapter/FieldRow.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/pca.ts#L66)
