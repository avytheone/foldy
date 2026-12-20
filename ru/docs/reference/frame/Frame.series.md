# Frame.series

`@foldy/frame` · function

Строит ленивую серию по оптике поля или выражению строки. Серия сохраняет ошибки и сервисы источника.

```ts
import { Frame } from "@foldy/frame"
```

```text
Frame.series(plan, $ => $.x)
plan.pipe(Frame.series(field))
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

### Внутри pipe

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const data = Frame.fromRows([{ x: 4 }, { x: 0 }])
const median = data.pipe(
  Frame.series($ => $.x),
  Frame.quantile(0.5, { method: "nearestRank", empty: "null" }),
  Effect.provide(Frame.local),
)
console.log(JSON.stringify(await Effect.runPromise(median)))
```

### Прямой вызов

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const data = Frame.fromRows([{ x: 4 }, { x: 0 }])
const median = Frame.series(data, $ => $.x).pipe(
  Frame.quantile(0.5, { method: "nearestRank", empty: "null" }),
  Effect.provide(Frame.local),
)
console.log(JSON.stringify(await Effect.runPromise(median)))
```

### Результат обоих вариантов

```json
0
```

## Поведение

Тип значения выводится по выражению. Для числового квантиля серии приведите необязательные значения к числу или `null`. Для запуска нужен `Frame.local`. Пустая серия и серия из пропусков дают `null`.

## TypeScript

Перегрузка 1

```ts
<A extends object, B>(column: (fields: Fields<A>) => Expr<B>): <E, R>(self: Frame<A, E, R>) => Series<B, E, R>
```

Перегрузка 2

```ts
<A extends object, E, R, B>(self: Frame<A, E, R>, column: (fields: Fields<A>) => Expr<B>): Series<B, E, R>
```

Перегрузка 3

```ts
<S extends object, K extends keyof S & string>(field: Field<S, K>): <A extends Pick<S, K>, E, R>(self: Frame<A, E, R>) => Series<A[K], E, R>
```

Перегрузка 4

```ts
<S extends object, K extends keyof S & string, A extends Pick<S, K>, E, R>(self: Frame<A, E, R>, field: Field<S, K>): Series<A[K], E, R>
```

### Другие пути импорта

- `import type { series } from "@foldy/frame/adapter"` · `typeof series`

## См. также

- [Группы и квантили](/foldy/ru/docs/aggregation.md)

- [Разрешить статистику и запретить выгрузку](/foldy/ru/docs/examples/frame/executor-errors.md)

[`Frame.Series`](/foldy/ru/docs/reference/frame/Frame.Series-type.md) · [`Frame.quantile`](/foldy/ru/docs/reference/frame/Frame.quantile.md) · [`Frame.field`](/foldy/ru/docs/reference/frame/Frame.field.md) · [`Frame.Fields`](/foldy/ru/docs/reference/frame/Frame.Fields.md) · [`Frame.Expr`](/foldy/ru/docs/reference/frame/Frame.Expr.md) · [`Frame`](/foldy/ru/docs/reference/frame/Frame.md) · [`Frame.Field`](/foldy/ru/docs/reference/frame/Frame.Field-type.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/frame.ts#L384)
