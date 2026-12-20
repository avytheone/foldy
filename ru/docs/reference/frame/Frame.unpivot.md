# Frame.unpivot

`@foldy/frame` · function

Преобразует выбранные столбцы в пары имени и значения в заданном порядке. Остальные поля остаются в каждой строке.

```ts
import { Frame } from "@foldy/frame"
```

```text
Frame.unpivot(plan, options)
plan.pipe(Frame.unpivot(options))
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

### Внутри pipe

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const data = Frame.fromRows([{ id: 1, am: null, pm: 0 }])
const plan = data.pipe(Frame.unpivot({
  columns: ["am", "pm"], namesTo: "slot", valuesTo: "n",
}))

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

### Прямой вызов

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const data = Frame.fromRows([{ id: 1, am: null, pm: 0 }])
const plan = Frame.unpivot(data, {
  columns: ["am", "pm"], namesTo: "slot", valuesTo: "n",
})

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

### Результат обоих вариантов

```json
[{"id":1,"slot":"am","n":null},{"id":1,"slot":"pm","n":0}]
```

## Поведение

Укажите непустой список `columns`. Тип поля `namesTo` — объединение этих имён, тип `valuesTo` — объединение типов значений. На каждую входную строку получится по строке на выбранное поле, включая `null`. На пустом входе их нет. Локально возможна постепенная выдача. Polars отклоняет этот шаг.

Выберите разные непустые имена, которые не перезаписывают сохраняемые столбцы. При совпадении имён возникнет `Frame.InvalidPlan`. Если схема неизвестна, совпадение может обнаружиться только при чтении строки.

## TypeScript

Перегрузка 1

```ts
<const C extends NonEmpty<string>, N extends string, V extends string>(options: Unpivot<C, N, V>): <A extends Record<C[number], unknown>, E, R>(self: Frame<A, E, R>) => Frame<UnpivotRow<A, C[number], N, V>, E, R>
```

Перегрузка 2

```ts
<const C extends NonEmpty<string>, N extends string, V extends string, A extends Record<C[number], unknown>, E, R>(self: Frame<A, E, R>, options: Unpivot<C, N, V>): Frame<UnpivotRow<A, C[number], N, V>, E, R>
```

### Типы из сигнатуры

```ts
type NonEmpty<A> = readonly [
    A,
    ...ReadonlyArray<A>
];
```

```ts
type Unpivot<C, N, V> = {
    readonly columns: C;
    readonly namesTo: N;
    readonly valuesTo: V;
};
```

```ts
type UnpivotRow<A, C extends keyof A, N extends string, V extends string> = Merge<Omit<A, C>, Readonly<Record<N, C> & Record<V, A[C]>>>;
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

- `import type { unpivot } from "@foldy/frame/adapter"` · `typeof unpivot`

## См. также

- [Разворот таблицы](/foldy/ru/docs/reshape.md)

- [Разделить продажи по каналам](/foldy/ru/docs/examples/frame/pivot.md)

[`Frame.pivot`](/foldy/ru/docs/reference/frame/Frame.pivot.md) · [`Frame.select`](/foldy/ru/docs/reference/frame/Frame.select.md) · [`Frame`](/foldy/ru/docs/reference/frame/Frame.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/reshape.ts#L36)
