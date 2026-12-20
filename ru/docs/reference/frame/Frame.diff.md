# Frame.diff

`@foldy/frame` · function

Сравнивает две версии по устойчивому ключу. Возвращает добавленные и удалённые записи, а также изменения выбранных полей. Совпадающие записи пропускает.

```ts
import { Frame } from "@foldy/frame"
```

```text
Frame.diff(before, after, options)
before.pipe(Frame.diff(after, options))
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

### Прямой вызов

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const before = Frame.fromRows([{ id: 1, n: 5 }])
const after = Frame.fromRows([{ id: 1, n: 8 }, { id: 2, n: 4 }])
const plan = Frame.diff(before, after, {
  key: ["id"], compare: ["n"],
})

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

### Внутри pipe

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const before = Frame.fromRows([{ id: 1, n: 5 }])
const after = Frame.fromRows([{ id: 1, n: 8 }, { id: 2, n: 4 }])
const plan = before.pipe(Frame.diff(after, {
  key: ["id"], compare: ["n"],
}))

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

### Результат обоих вариантов

```json
[{"kind":"changed","key":{"id":1},"before":{"n":5},"after":{"n":8}},{"kind":"added","key":{"id":2},"before":null,"after":{"n":4}}]
```

## Поведение

В `key` нужен непустой список, в `compare` — список общих полей для сравнения. Пустой список сравнения выявит только добавления и удаления. Значения сравниваются по правилам Effect. Отсутствие необязательного поля отличается от явных `undefined` и `null`. В JSON эта разница может потеряться.

Локальный исполнитель проверяет обе стороны на уникальность и наличие ключей до выдачи различий. Пропущенный ключ даёт `missing-diff-key`, повтор — `duplicate-diff-key`. Сравнение с пустой версией даёт только добавления или удаления. Ошибки и сервисы объединяются. Polars не поддерживает эту операцию.

## TypeScript

Перегрузка 1

```ts
<B extends object, BE, BR, const K extends NonEmpty<Name<B>>, const C extends ReadonlyArray<Name<B>>>(after: Frame<B, BE, BR>, options: Compare<K, C>): <A extends object, E, R>(before: Frame<A, E, R> & HasKeys<A, K[number] | C[number]>) => Frame<Difference<A, B, K[number], C[number]>, E | BE, R | BR>
```

Перегрузка 2

```ts
<A extends object, B extends object, AE, AR, BE, BR, const K extends NonEmpty<CommonName<A, B>>, const C extends ReadonlyArray<CommonName<A, B>>>(before: Frame<A, AE, AR>, after: Frame<B, BE, BR>, options: Compare<K, C>): Frame<Difference<A, B, K[number], C[number]>, AE | BE, AR | BR>
```

### Типы из сигнатуры

```ts
type NonEmpty<A> = readonly [
    A,
    ...ReadonlyArray<A>
];
```

```ts
type Name<A> = Extract<keyof A, string>;
```

```ts
type Compare<K, C> = {
    readonly key: K;
    readonly compare: C;
};
```

```ts
type HasKeys<A, K> = [
    K
] extends [
    keyof A
] ? unknown : never;
```

```ts
type Difference<A, B, K, C> = DiffRow<DiffKey<A, K> | DiffKey<B, K>, Pick<A, Extract<C, keyof A>>, Pick<B, Extract<C, keyof B>>>;
```

```ts
type DiffKey<A, K> = {
    [P in Extract<K, keyof A>]-?: NonNullable<A[P]>;
};
```

```ts
type CommonName<A, B> = Name<A> & keyof B;
```

### Другие пути импорта

- `import type { diff } from "@foldy/frame/adapter"` · `typeof diff`

## Диагностика

- [`duplicate-diff-key`](/foldy/ru/docs/troubleshooting/#duplicate-diff-key) — Для `Frame.diff` нужна одна строка на ключ в каждом снимке. Уточните ключ или предварительно сверните строки.
- [`missing-diff-key`](/foldy/ru/docs/troubleshooting/#missing-diff-key) — В ключе сравнения есть пропуск. Исправьте или отклоните неполные идентификаторы до `Frame.diff`.

## См. также

- [Сравнить два снимка](/foldy/ru/docs/compare-snapshots.md)

- [Сверить поставку](/foldy/ru/docs/examples/frame/delivery.md)

[`Frame.DiffRow`](/foldy/ru/docs/reference/frame/Frame.DiffRow.md) · [`Frame.join`](/foldy/ru/docs/reference/frame/Frame.join.md) · [`Frame.withMaterialized`](/foldy/ru/docs/reference/frame/Frame.withMaterialized.md) · [`Frame.DataViolation`](/foldy/ru/docs/reference/frame/Frame.DataViolation.md) · [`Frame`](/foldy/ru/docs/reference/frame/Frame.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/combine.ts#L55)
