# Frame.dropDuplicates

`@foldy/frame` · function

Сохраняет строки целиком по непустому списку ключей `by`. По умолчанию остаётся первая строка для каждого ключа в текущем порядке.

```ts
import { Frame } from "@foldy/frame"
```

```text
Frame.dropDuplicates(plan, { by: ["id"], keep: "last" })
plan.pipe(Frame.dropDuplicates({ by: ["id"], keep: "last" }))
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

### Внутри pipe

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const revisions = Frame.fromRows([{ id: 1, v: 1 }, { id: 1, v: 2 }])
const ordered = revisions.pipe(Frame.orderBy($ => [$.v.asc()]))
const plan = ordered.pipe(Frame.dropDuplicates({ by: ["id"], keep: "last" }))

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

### Прямой вызов

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const revisions = Frame.fromRows([{ id: 1, v: 1 }, { id: 1, v: 2 }])
const ordered = revisions.pipe(Frame.orderBy($ => [$.v.asc()]))
const plan = Frame.dropDuplicates(ordered, { by: ["id"], keep: "last" })

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

### Результат обоих вариантов

```json
[{"id":1,"v":2}]
```

## Поведение

Отсортируйте по редакции, если нужна самая свежая строка. При `keep: "last"` останется последнее вхождение. При `"none"` удалятся все строки повторяющихся ключей. Оба режима требуют чтения до конца. Неверный режим приводит к `Frame.InvalidPlan`.

Локально `null`, `undefined` и отсутствующее поле ключа попадают в одну категорию. В отличие от `Frame.distinct`, неключевые поля сохраняются. Операция работает и в Polars. На пустом входе новые строки не появляются.

## TypeScript

Перегрузка 1

```ts
<const K extends NonEmpty<string>>(options: DropBy<K>): <A extends object, E, R>(self: WithFields<A, E, R, K[number]>) => Frame<A, E, R>
```

Перегрузка 2

```ts
<A extends object, E, R>(self: Frame<A, E, R>, options: DropBy<NonEmpty<Extract<keyof A, string>>>): Frame<A, E, R>
```

### Типы из сигнатуры

```ts
type NonEmpty<A> = readonly [
    A,
    ...ReadonlyArray<A>
];
```

```ts
type DropBy<K> = {
    readonly by: K;
    readonly keep?: DropDuplicatesOptions["keep"];
};
```

```ts
interface DropDuplicatesOptions {
    readonly by: ReadonlyArray<string>;
    readonly keep: "first" | "last" | "none";
}
```

```ts
type WithFields<A extends object, E, R, K> = Frame<A, E, R> & ([
    K
] extends [
    keyof A
] ? unknown : never);
```

### Другие пути импорта

- `import type { dropDuplicates } from "@foldy/frame/adapter"` · `typeof dropDuplicates`

## См. также

- [Строки и выражения](/foldy/ru/docs/queries.md)

- [Принять выгрузку после сбоя](/foldy/ru/docs/examples/frame/concat.md)

[`Frame.distinct`](/foldy/ru/docs/reference/frame/Frame.distinct.md) · [`Frame.orderBy`](/foldy/ru/docs/reference/frame/Frame.orderBy.md) · [`Frame.join`](/foldy/ru/docs/reference/frame/Frame.join.md) · [`Frame`](/foldy/ru/docs/reference/frame/Frame.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/frame.ts#L369)
