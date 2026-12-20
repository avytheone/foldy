# Frame.requireValues

`@foldy/frame` · function

Оставляет строки с известными значениями во всех перечисленных полях. Эти поля становятся обязательными и исключают пропуск.

```ts
import { Frame } from "@foldy/frame"
```

```text
Frame.requireValues(plan, "name", "age")
plan.pipe(Frame.requireValues("name", "age"))
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

### Внутри pipe

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const data: { x?: number | null }[] = [{}, { x: null }, { x: 0 }]
const plan = Frame.fromRows(data).pipe(Frame.requireValues("x"))
type Row = Frame.Row<typeof plan> // x: number

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

### Прямой вызов

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const data: { x?: number | null }[] = [{}, { x: null }, { x: 0 }]
const plan = Frame.requireValues(Frame.fromRows(data), "x")
type Row = Frame.Row<typeof plan> // x: number

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

### Результат обоих вариантов

```json
[{"x":0}]
```

## Поведение

Укажите хотя бы одно имя поля. Отсутствие свойства, `null` и `undefined` исключают строку. Ноль, `false` и пустая строка сохраняются. Пустой вход остаётся пустым. Фильтр работает локально и в Polars, сохраняя ошибки и сервисы источника.

## TypeScript

Перегрузка 1

```ts
<const K extends NonEmpty<string>>(...fields: K): <A extends object, E, R>(self: WithFields<A, E, R, K[number]>) => Frame<Present<A, Extract<K[number], keyof A>>, E, R>
```

Перегрузка 2

```ts
<A extends object, E, R, const K extends NonEmpty<Extract<keyof A, string>>>(self: Frame<A, E, R>, ...fields: K): Frame<Present<A, K[number]>, E, R>
```

### Типы из сигнатуры

```ts
type NonEmpty<A> = readonly [
    A,
    ...ReadonlyArray<A>
];
```

```ts
type WithFields<A extends object, E, R, K> = Frame<A, E, R> & ([
    K
] extends [
    keyof A
] ? unknown : never);
```

```ts
type Present<A, K extends keyof A> = Omit<A, K> & {
    [P in K]-?: NonNullable<A[P]>;
};
```

### Другие пути импорта

- `import type { requireValues } from "@foldy/frame/adapter"` · `typeof requireValues`

## См. также

- [Обработать пропущенные значения](/foldy/ru/docs/missing-values.md)

- [Можно ли загрузить каталог?](/foldy/ru/docs/examples/quality/catalog.md)
- [Какая цена действовала на кассе?](/foldy/ru/docs/examples/quality/prices-at-sale.md)
- [Сколько продали за ночь?](/foldy/ru/docs/examples/frame/window.md)

[`Frame.where`](/foldy/ru/docs/reference/frame/Frame.where.md) · [`expr.fillNull`](/foldy/ru/docs/reference/frame/expr.fillNull.md) · [`expr.isNotNull`](/foldy/ru/docs/reference/frame/expr.isNotNull.md) · [`Frame`](/foldy/ru/docs/reference/frame/Frame.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/frame.ts#L167)
