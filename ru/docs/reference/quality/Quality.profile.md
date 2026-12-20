# Quality.profile

`@foldy/quality` · function

Выполняет одну общую сводку по явно заданным скалярным столбцам. Собирает только итоговую строку.

```ts
import { Quality } from "@foldy/quality"
```

```text
Quality.profile(plan, "sku", "fee")
plan.pipe(Quality.profile("sku", "fee"))
```

Результат `Quality.Profile`

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

### Внутри pipe

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Quality } from "@foldy/quality"

const input = Frame.fromRows([{ sku: "A", fee: 0 }, { sku: "A", fee: null }])
const measured = input.pipe(Quality.profile("sku", "fee"))
const profile: Quality.Profile<"sku" | "fee"> = await Effect.runPromise(measured.pipe(Effect.provide(Frame.local)))
const sku: Quality.ColumnProfile = profile.columns.sku
console.log(JSON.stringify({ sku, missingFees: profile.columns.fee.missing }))
```

### Прямой вызов

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Quality } from "@foldy/quality"

const input = Frame.fromRows([{ sku: "A", fee: 0 }, { sku: "A", fee: null }])
const measured = Quality.profile(input, "sku", "fee")
const profile: Quality.Profile<"sku" | "fee"> = await Effect.runPromise(measured.pipe(Effect.provide(Frame.local)))
const sku: Quality.ColumnProfile = profile.columns.sku
console.log(JSON.stringify({ sku, missingFees: profile.columns.fee.missing }))
```

### Результат обоих вариантов

```json
{"sku":{"known":2,"missing":0,"missingRate":0,"distinctKnown":1,"duplicates":1},"missingFees":1}
```

## Поведение

Передайте разные непустые имена литералами или фиксированным кортежем. Нужно хотя бы одно имя. Вложенные значения сначала вынесите в скалярные столбцы. Каждый запуск охватывает весь результат запроса без выборки.

Effect сохраняет ошибки и сервисы источника, добавляя `Frame.Failure` и `Frame.Executor`. Простой локальный поток открывается один раз. Точный подсчёт разных значений хранит множество на каждый столбец. Polars выполняет поддерживаемые сводки нативно.

## TypeScript

Перегрузка 1

```ts
<const F extends Names>(...fields: F & Fixed<F>): <A extends object, E, R>(input: Frame<A, E, R> & ([F[number]] extends [ScalarKey<NoInfer<A>>] ? unknown : never)) => Measured<F, E, R>
```

Перегрузка 2

```ts
<A extends object, E, R, const F extends Names<ScalarKey<NoInfer<A>>>>(input: Frame<A, E, R>, ...fields: F & Fixed<F>): Measured<F, E, R>
```

### Типы из сигнатуры

```ts
type Names<K extends string = string> = readonly [
    K,
    ...K[]
];
```

```ts
type Fixed<F extends Names> = number extends F["length"] ? never : true extends Types.IsUnion<F> ? never : {
    [I in keyof F]: string extends F[I] ? never : true extends Types.IsUnion<F[I]> ? never : F[I];
};
```

```ts
type ScalarKey<A> = {
    [K in Field<A>]-?: unknown extends A[K] ? never : [
        A[K]
    ] extends [
        Cell
    ] ? K : never;
}[Field<A>];
```

```ts
type Field<A> = Extract<keyof A, string>;
```

```ts
type Cell = string | number | boolean | bigint | null | undefined;
```

```ts
type Measured<F extends Names, E, R> = Effect.Effect<Profile<F[number]>, E | Frame.Failure, R | Frame.Executor>;
```

## См. также

- [Качество данных перед загрузкой](/foldy/ru/docs/quality.md)

- [Каждый артикул указывает на одну строку?](/foldy/ru/docs/examples/quality/profile.md)
- [Можно ли загрузить каталог?](/foldy/ru/docs/examples/quality/catalog.md)
- [Какая цена действовала на кассе?](/foldy/ru/docs/examples/quality/prices-at-sale.md)

[`Quality.Profile`](/foldy/ru/docs/reference/quality/Quality.Profile-type.md) · [`Quality.assess`](/foldy/ru/docs/reference/quality/Quality.assess.md) · [`Quality.diff`](/foldy/ru/docs/reference/quality/Quality.diff.md) · [`Frame.summarize`](/foldy/ru/docs/reference/frame/Frame.summarize.md) · [`Frame.nUnique`](/foldy/ru/docs/reference/frame/Frame.nUnique.md) · [`Stats.describe`](/foldy/ru/docs/reference/stats/Stats.describe.md) · [`Frame`](/foldy/ru/docs/reference/frame/Frame.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/quality/src/profile.ts#L38)
