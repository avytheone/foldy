# Frame.pivot

`@foldy/frame` · function

Разворачивает перечисленные строковые категории в столбцы. Для каждого встретившегося индекса оставляет строку и заполняет только отсутствующие ячейки.

```ts
import { Frame } from "@foldy/frame"
```

```text
Frame.pivot(plan, options)
plan.pipe(Frame.pivot(options))
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

### Внутри pipe

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const data = Frame.fromRows([{ id: 1, slot: "am", n: null }])
const plan = data.pipe(Frame.pivot({
  index: ["id"], columns: "slot", values: "n",
  levels: ["am", "pm"], fill: 0,
}))

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

### Прямой вызов

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const data = Frame.fromRows([{ id: 1, slot: "am", n: null }])
const plan = Frame.pivot(data, {
  index: ["id"], columns: "slot", values: "n",
  levels: ["am", "pm"], fill: 0,
})

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

### Результат обоих вариантов

```json
[{"id":1,"am":null,"pm":0}]
```

## Поведение

В `index` перечислите ключевые поля. Пустой список образует одну группу при наличии строк. Поле `columns` называет категорию, `values` — измерение. Непустой кортеж `levels` задаёт выходные ключи. Их типы объединяют тип измерения и обязательный литерал `fill`. Записанный `null` сохранится даже при заполнении нулём.

Локальный исполнитель хранит группы. Повтор ячейки даёт `duplicate-pivot-cell`. Объедините повторы заранее в сводке. Неизвестная или пропущенная категория даёт `unknown-pivot-category`. Повтор выходных имён вызывает `Frame.InvalidPlan`. Пустой вход даёт ноль строк. Polars не поддерживает этот шаг.

## TypeScript

Перегрузка 1

```ts
<const I extends ReadonlyArray<string>, C extends string, V extends string, const L extends NonEmpty<string>, const F extends Literal>(options: Pivot<I, C, V, L, F>): <A extends PivotInput<I[number], C, V>, E, R>(self: Frame<A, E, R>) => Frame<PivotRow<A, I[number], L[number], A[V] | F>, E, R>
```

Перегрузка 2

```ts
<const I extends ReadonlyArray<string>, C extends string, V extends string, const L extends NonEmpty<string>, const F extends Literal, A extends PivotInput<I[number], C, V>, E, R>(self: Frame<A, E, R>, options: Pivot<I, C, V, L, F>): Frame<PivotRow<A, I[number], L[number], A[V] | F>, E, R>
```

### Типы из сигнатуры

```ts
type NonEmpty<A> = readonly [
    A,
    ...ReadonlyArray<A>
];
```

```ts
type Pivot<I, C, V, L, F> = {
    readonly index: I;
    readonly columns: C;
    readonly values: V;
    readonly levels: L;
    readonly fill: F;
};
```

```ts
type PivotInput<I extends string, C extends string, V extends string> = Record<I | C | V, unknown> & Record<C, string | null>;
```

```ts
type PivotRow<A, I extends keyof A, L extends string, Value> = Merge<Pick<A, I>, Readonly<Record<L, Value>>>;
```

```ts
type Merge<A, B> = Simplify<Omit<A, keyof B> & B>;
```

```ts
type Simplify<A> = {
    [K in keyof A]: A[K];
};
```

### Другие пути импорта

- `import type { pivot } from "@foldy/frame/adapter"` · `typeof pivot`

## Диагностика

- [`unknown-pivot-category`](/foldy/ru/docs/troubleshooting/#unknown-pivot-category) — В `Frame.pivot` встретилась необъявленная категория. Задайте явное соответствие или обновите выходные столбцы.
- [`duplicate-pivot-cell`](/foldy/ru/docs/troubleshooting/#duplicate-pivot-cell) — В одну ячейку попало несколько значений. Уточните ключ или агрегируйте их перед `Frame.pivot`.

## См. также

- [Разворот таблицы](/foldy/ru/docs/reshape.md)

- [Разделить продажи по каналам](/foldy/ru/docs/examples/frame/pivot.md)

[`Frame.unpivot`](/foldy/ru/docs/reference/frame/Frame.unpivot.md) · [`Frame.groupBy`](/foldy/ru/docs/reference/frame/Frame.groupBy.md) · [`Frame.summarize`](/foldy/ru/docs/reference/frame/Frame.summarize.md) · [`Literal`](/foldy/ru/docs/reference/frame/adapter/Literal.md) · [`Frame`](/foldy/ru/docs/reference/frame/Frame.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/reshape.ts#L15)
