# Frame.where

`@foldy/frame` · function

Оставляет только строки, на которых условие истинно. Тип строки сохраняется.

```ts
import { Frame } from "@foldy/frame"
```

```text
Frame.where(plan, $ => $.n.gt(0))
plan.pipe(Frame.where($ => $.n.gt(0)))
```

Результат `Frame<A, E, R>`

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

### Внутри pipe

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const source = Frame.fromRows([{ n: 0 }, { n: null }, { n: 5 }])
const plan = source.pipe(Frame.where($ => $.n.gt(0)))

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

### Прямой вызов

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const source = Frame.fromRows([{ n: 0 }, { n: null }, { n: 5 }])
const plan = Frame.where(source, $ => $.n.gt(0))

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

### Результат обоих вариантов

```json
[{"n":5}]
```

## Как задать условие

Функция вызывается при добавлении шага к фрейму. На входе `Frame.Fields<A>`, на выходе выражение для строки. Пишите `$.n.gt(0)`. Обычное сравнение JavaScript сработало бы один раз на самом объекте выражения. Для повторного применения к разным строкам объявите `Frame.Filter` или передайте в конвейер условие поля либо `Selection.where`.

## Поведение

Ложный и неизвестный ответы исключают строку. `$.n.isNull()` находит `null`, `undefined` и отсутствующие значения. `$.n.isNotNull()` отсекает такие строки, но тип не сужает. Для сужения есть `Frame.requireValues`. Пустой вход остаётся пустым. Порядок оставшихся строк сохраняется.

## Ограничения и ошибки

Новые сервисы не нужны. Локальный фильтр может отдавать совпадения по мере чтения. Polars переводит поддерживаемые условия. Выражение из другой области может привести к `Frame.InvalidPlan`. Чтобы защитить вычисление с ограниченной областью определения, используйте `Frame.ifElse`. У `expr.and` могут вычисляться оба операнда.

## TypeScript

Перегрузка 1

```ts
<K extends string, V>(rule: FieldSelection<K, V>): <A extends Record<K, V>, E, R>(self: Frame<A, E, R>) => Frame<A, E, R>
```

Перегрузка 2

```ts
<A extends object>(rule: Condition<A>): <B extends A, E, R>(self: Frame<B, E, R>) => Frame<B, E, R>
```

Перегрузка 3

```ts
<A extends object>(rule: Predicate<A>): Transform<A>
```

Перегрузка 4

```ts
<A extends object>(rule: NamedFilter<A>): <B extends A, E, R>(self: Frame<B, E, R>) => Frame<B, E, R>
```

Перегрузка 5

```ts
<A extends object, E, R>(self: Frame<A, E, R>, rule: Predicate<A>): Frame<A, E, R>
```

Перегрузка 6

```ts
<A extends object, B extends A, E, R>(self: Frame<B, E, R>, rule: NamedFilter<A>): Frame<B, E, R>
```

### Типы из сигнатуры

```ts
type Predicate<A extends object> = (fields: Fields<A>) => Expr<boolean | null>;
```

### Другие пути импорта

- `import type { where } from "@foldy/frame/adapter"` · `typeof where`

## См. также

- [Отфильтровать строки и вычислить столбец](/foldy/ru/docs/transform-rows.md)

- [Что заканчивается на полке?](/foldy/ru/docs/examples/frame/shelf.md)
- [Можно ли загрузить каталог?](/foldy/ru/docs/examples/quality/catalog.md)
- [Привести каталог в порядок](/foldy/ru/docs/examples/frame/catalog.md)

[`Frame.requireValues`](/foldy/ru/docs/reference/frame/Frame.requireValues.md) · [`Frame.Filter`](/foldy/ru/docs/reference/frame/Frame.Filter.md) · [`Frame.select`](/foldy/ru/docs/reference/frame/Frame.select.md) · [`Selection.where`](/foldy/ru/docs/reference/frame/selection/Selection.where.md) · [`expr.isNull`](/foldy/ru/docs/reference/frame/expr.isNull.md) · [`Frame.FieldSelection`](/foldy/ru/docs/reference/frame/Frame.FieldSelection.md) · [`Frame`](/foldy/ru/docs/reference/frame/Frame.md) · [`Condition`](/foldy/ru/docs/reference/frame/selection/Condition.md) · [`Frame.Fields`](/foldy/ru/docs/reference/frame/Frame.Fields.md) · [`Frame.Expr`](/foldy/ru/docs/reference/frame/Frame.Expr.md) · [`Frame.Transform`](/foldy/ru/docs/reference/frame/Frame.Transform.md) · [`NamedFilter`](/foldy/ru/docs/reference/frame/adapter/NamedFilter.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/frame.ts#L152)
