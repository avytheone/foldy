# Frame.distinct

`@foldy/frame` · function

Возвращает по одной строке на каждую уникальную строку или комбинацию выбранных полей.

```ts
import { Frame } from "@foldy/frame"
```

```text
Frame.distinct(plan)
Frame.distinct(plan, "site")
plan.pipe(Frame.distinct("site"))
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

### Внутри pipe

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const data = Frame.fromRows([{ id: 1, site: "A" }, { id: 2, site: "A" }])
const plan = data.pipe(Frame.distinct("site"))

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

### Прямой вызов

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const data = Frame.fromRows([{ id: 1, site: "A" }, { id: 2, site: "A" }])
const plan = Frame.distinct(data, "site")

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

### Результат обоих вариантов

```json
[{"site":"A"}]
```

## Поведение

Если указаны имена, остаются только эти столбцы. Локально сохраняется первое вхождение, множество ключей растёт в памяти, а отсутствие собственного поля отличается от явных `undefined` и `null`. Пустой вход остаётся пустым. Polars поддерживает операцию на совместимых источниках.

## TypeScript

Перегрузка 1

```ts
<const K extends readonly [] | NonEmpty<string>>(...fields: K): <A extends object, E, R>(self: WithFields<A, E, R, K[number]>) => Frame<DistinctRow<A, K>, E, R>
```

Перегрузка 2

```ts
<A extends object, E, R, const K extends readonly [] | NonEmpty<Extract<keyof A, string>>>(self: Frame<A, E, R>, ...fields: K): Frame<DistinctRow<A, K>, E, R>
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
type DistinctRow<A, K extends ReadonlyArray<string>> = K extends readonly [
] ? A : Pick<A, Extract<K[number], keyof A>>;
```

### Другие пути импорта

- `import type { distinct } from "@foldy/frame/adapter"` · `typeof distinct`

## См. также

- [Строки и выражения](/foldy/ru/docs/queries.md)

- [Привести каталог в порядок](/foldy/ru/docs/examples/frame/catalog.md)

[`Frame.dropDuplicates`](/foldy/ru/docs/reference/frame/Frame.dropDuplicates.md) · [`Frame.nUnique`](/foldy/ru/docs/reference/frame/Frame.nUnique.md) · [`Frame.select`](/foldy/ru/docs/reference/frame/Frame.select.md) · [`Frame`](/foldy/ru/docs/reference/frame/Frame.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/frame.ts#L357)
