# Frame.summarize

`@foldy/frame` · function

Сворачивает таблицу в одну строку или вычисляет по строке на группу. Каждое выходное поле задаётся групповым выражением.

```ts
import { Frame } from "@foldy/frame"
```

```text
Frame.summarize(plan, $ => ({ mean: Frame.mean($.x) }))
plan.pipe(Frame.summarize(() => ({ n: Frame.count() })))
```

Результат `Frame<Summary<Keys, Projection>, E, R>`

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

### Внутри pipe

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const data = Frame.fromRows([{ x: null }, { x: null }])
const plan = data.pipe(
  Frame.summarize($ => ({
    rows: Frame.count(),
    known: Frame.countWhere($.x.isNotNull()),
    mean: Frame.mean($.x),
  })),
)

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

### Прямой вызов

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const data = Frame.fromRows([{ x: null }, { x: null }])
const plan = Frame.summarize(data, $ => ({
  rows: Frame.count(),
  known: Frame.countWhere($.x.isNotNull()),
  mean: Frame.mean($.x),
}))

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

### Результат обоих вариантов

```json
[{"rows":2,"known":0,"mean":null}]
```

## От строк к значению

Вызов `Frame.mean($.x)` превращает выражение строки в групповое. Два групповых выражения можно соединить, например `Frame.sum($.sales).sub(Frame.sum($.cost))`. Одно поле `$.x` не задаёт единственного значения для группы. Выберите агрегат или включите поле в ключи.

Ключи группы попадают в результат автоматически. В локальном исполнителе одноимённый столбец сводки заменит ключ и в типе, и в данных. Разные имена сохранят группировку и облегчат перенос запроса.

## Зачем рядом со средним число строк?

Без группировки даже пустой вход даёт строку. `Frame.count` возвращает ноль. `Frame.sum` и `Frame.mean` пропускают `null`, `undefined` и отсутствующие значения, а без известных значений дают `null`. Посчитайте известные наблюдения, чтобы отличить пустую выборку от таблицы с пропусками во всех строках. После группировки пустого входа строк не будет.

## Ограничения и ошибки

До выдачи сводки исполнитель должен закончить чтение. Локальные суммы и счётчики обновляются по ходу чтения. Для квантилей может понадобиться хранить наблюдения. Неконечное слагаемое вызывает `Frame.DataViolation`. Polars поддерживает часть агрегатов и групповой арифметики. Ошибки и сервисы источника сохраняются.

## TypeScript

Перегрузка 1

```ts
<A extends object, const P extends Projection<"group">>(build: Build<A, P>): <K extends object | null, E, R>(self: Query<A, K, E, R>) => Frame<Summary<K, P>, E, R>
```

Перегрузка 2

```ts
<A extends object, K extends object | null, E, R, const P extends Projection<"group">>(self: Query<A, K, E, R>, build: Build<A, P>): Frame<Summary<K, P>, E, R>
```

### Типы из сигнатуры

```ts
type Projection<P extends ExprPhase = "row"> = {
    readonly [column: string]: Expr<unknown, P>;
    readonly [column: symbol]: never;
};
```

```ts
type Build<A extends object, P> = (fields: Fields<A>) => P;
```

```ts
type Summary<K, P> = K extends object ? Omit<K, keyof P> & Values<P> : Values<P>;
```

```ts
type Values<P> = {
    readonly [K in keyof P]: ExprValue<P[K]>;
};
```

### Другие пути импорта

- `import type { summarize } from "@foldy/frame/adapter"` · `typeof summarize`

## См. также

- [Сгруппировать запросы и посчитать долю](/foldy/ru/docs/group-report.md)

- [Можно ли загрузить каталог?](/foldy/ru/docs/examples/quality/catalog.md)
- [Сколько стоит заказ?](/foldy/ru/docs/examples/frame/restock.md)
- [Привести каталог в порядок](/foldy/ru/docs/examples/frame/catalog.md)

[`Frame.groupBy`](/foldy/ru/docs/reference/frame/Frame.groupBy.md) · [`Frame.count`](/foldy/ru/docs/reference/frame/Frame.count.md) · [`Frame.share`](/foldy/ru/docs/reference/frame/Frame.share.md) · [`Frame.mean`](/foldy/ru/docs/reference/frame/Frame.mean.md) · [`Frame.ratio`](/foldy/ru/docs/reference/frame/Frame.ratio.md) · [`Frame.window`](/foldy/ru/docs/reference/frame/Frame.window.md) · [`Frame.ExprPhase`](/foldy/ru/docs/reference/frame/Frame.ExprPhase.md) · [`Frame.Expr`](/foldy/ru/docs/reference/frame/Frame.Expr.md) · [`Frame.Fields`](/foldy/ru/docs/reference/frame/Frame.Fields.md) · [`Query`](/foldy/ru/docs/reference/frame/adapter/Query.md) · [`Frame`](/foldy/ru/docs/reference/frame/Frame.md) · [`ExprValue`](/foldy/ru/docs/reference/frame/adapter/ExprValue.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/frame.ts#L262)
