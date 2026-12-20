# Frame.indexBy

`@foldy/frame` · function

Задаёт поиск по меткам. Передайте `.loc(labels)` в конвейер, чтобы получить все совпадения в порядке меток.

```ts
import { Frame } from "@foldy/frame"
```

```text
plan.pipe(Frame.indexBy("id").loc([3, 1]))
plan.pipe(Frame.indexBy("x", "y").loc([[3, 1]]))
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const data = Frame.fromRows([{ id: 1 }, { id: 3 }, { id: 3 }])
const plan = data.pipe(Frame.indexBy("id").loc([3, 1]))

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Результат

```json
[{"id":3},{"id":3},{"id":1}]
```

## Поведение

Для одного столбца метка скалярная. Для составного ключа каждая метка — кортеж. Допустимы строки, конечные числа, логические значения и bigint. Повтор метки повторяет совпадения. Пропущенный ключ не совпадёт. Метка без совпадений даёт `missing-index-key` даже на пустом входе.

Метод описывает шаг плана для локального исполнителя или Polars. Постоянного индекса он не хранит. Если нужны существующие совпадения в порядке входа, используйте `expr.isIn`.

## TypeScript

```ts
<const K extends NonEmpty<string>>(...fields: K): { readonly loc: <const L extends ReadonlyArray<IndexLabel<Record<string, IndexAtom>, K>>>(labels: L) => <A extends object, E, R>(input: Frame<A, E, R> & IndexConstraint<NoInfer<A>, K, L[number]>) => Frame<A, E, R>; }
```

### Типы из сигнатуры

```ts
type NonEmpty<A> = readonly [
    A,
    ...ReadonlyArray<A>
];
```

```ts
type IndexLabel<A, K extends NonEmpty<string>> = K extends readonly [
    string
] ? NonNullable<A[Extract<K[0], keyof A>]> : {
    readonly [I in keyof K]: NonNullable<A[Extract<K[I], keyof A>]>;
};
```

```ts
type IndexConstraint<A, K extends NonEmpty<string>, L> = [
    Unindexable<A, K[number]>
] extends [
    never
] ? [
    L
] extends [
    IndexLabel<A, K>
] ? unknown : never : never;
```

```ts
type Unindexable<A, K extends string> = K extends keyof A ? unknown extends A[K] ? K : [
    NonNullable<A[K]>
] extends [
    never
] ? K : [
    NonNullable<A[K]>
] extends [
    IndexAtom
] ? never : K : K;
```

### Другие пути импорта

- `import type { indexBy } from "@foldy/frame/adapter"` · `typeof indexBy`

## Диагностика

- [`missing-index-key`](/foldy/ru/docs/troubleshooting/#missing-index-key) — Для `Frame.indexBy` не нашлось запрошенного ключа. Проверьте написание, типы значений и режим отсутствующих ключей.

## См. также

- [Сравнить два снимка](/foldy/ru/docs/compare-snapshots.md)

- [Найти альбом по заявке](/foldy/ru/docs/examples/frame/indexing.md)

[`Frame.takeAt`](/foldy/ru/docs/reference/frame/Frame.takeAt.md) · [`Frame.where`](/foldy/ru/docs/reference/frame/Frame.where.md) · [`Frame.join`](/foldy/ru/docs/reference/frame/Frame.join.md) · [`IndexAtom`](/foldy/ru/docs/reference/frame/adapter/IndexAtom.md) · [`Frame`](/foldy/ru/docs/reference/frame/Frame.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/frame.ts#L114)
