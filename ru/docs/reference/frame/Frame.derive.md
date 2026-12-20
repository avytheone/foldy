# Frame.derive

`@foldy/frame` · function

Добавляет или заменяет столбцы, сохраняя все строки и остальные поля.

```ts
import { Frame } from "@foldy/frame"
```

```text
Frame.derive(plan, $ => ({ total: $.n.mul($.price) }))
plan.pipe(Frame.derive($ => ({ total: $.n.mul($.price) })))
```

Результат `Frame<Omit<A, keyof Added> & Added, E, R>`

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

### Внутри pipe

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const source = Frame.fromRows([{ n: 2, price: 5 }])
const plan = source.pipe(Frame.derive($ => ({
  price: $.price.add(1),
  total: $.price.mul($.n),
})))

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

### Прямой вызов

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const source = Frame.fromRows([{ n: 2, price: 5 }])
const plan = Frame.derive(source, $ => ({
  price: $.price.add(1),
  total: $.price.mul($.n),
}))

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

### Результат обоих вариантов

```json
[{"n":2,"price":6,"total":10}]
```

## Один шаг читает один вход

Ключи возвращённого объекта задают имена новых столбцов. Каждое выражение видит только исходные поля. Если в одном вызове заменить `price` и посчитать `total`, то `total` использует старую цену. Разбейте вычисление на два шага, чтобы применить новую цену. Исходный план остаётся доступен отдельно.

## Поведение

Тип заменённого поля выводится по новому выражению. Если множитель допускает пропуск, произведение тоже может быть `null`. Используйте `expr.fillNull`, только когда подстановка осмысленна. В конвейере можно передать `field.over` с сохранением типа. Для изменения по условию есть `Frame.update`.

Пустой вход остаётся пустым. Ленивый шаг сохраняет ошибки и требования источника. Локальное выполнение идёт по строкам. Polars проверяет операции и входные типы. Некорректный аргумент арифметической операции может привести к ошибке при выполнении.

## TypeScript

Перегрузка 1

```ts
<K extends string, V, Out extends V>(build: FieldUpdate<K, V, Out>): <A extends Record<K, V>, E, R>(self: Frame<A, E, R>) => Frame<Derived<A, Readonly<Record<K, Expr<Out>>>>, E, R>
```

Перегрузка 2

```ts
<A extends object, const P extends Projection>(build: Build<A, P>): Transform<A, Derived<A, P>>
```

Перегрузка 3

```ts
<A extends object, E, R, const P extends Projection>(self: Frame<A, E, R>, build: Build<A, P>): Frame<Derived<A, P>, E, R>
```

### Типы из сигнатуры

```ts
type Derived<A, P> = Omit<A, keyof P> & Values<P>;
```

```ts
type Values<P> = {
    readonly [K in keyof P]: ExprValue<P[K]>;
};
```

```ts
type Projection<P extends ExprPhase = "row"> = {
    readonly [column: string]: Expr<unknown, P>;
    readonly [column: symbol]: never;
};
```

```ts
type Build<A extends object, P> = (fields: Fields<A>) => P;
```

### Другие пути импорта

- `import type { derive } from "@foldy/frame/adapter"` · `typeof derive`

## См. также

- [Отфильтровать строки и вычислить столбец](/foldy/ru/docs/transform-rows.md)

- [Можно ли загрузить каталог?](/foldy/ru/docs/examples/quality/catalog.md)
- [Какая цена действовала на кассе?](/foldy/ru/docs/examples/quality/prices-at-sale.md)
- [Сколько стоит заказ?](/foldy/ru/docs/examples/frame/restock.md)

[`Frame.select`](/foldy/ru/docs/reference/frame/Frame.select.md) · [`Frame.update`](/foldy/ru/docs/reference/frame/Frame.update.md) · [`field.over`](/foldy/ru/docs/reference/frame/field.over.md) · [`Frame.ifElse`](/foldy/ru/docs/reference/frame/Frame.ifElse.md) · [`Frame.requireValues`](/foldy/ru/docs/reference/frame/Frame.requireValues.md) · [`Frame.FieldUpdate`](/foldy/ru/docs/reference/frame/Frame.FieldUpdate.md) · [`Frame`](/foldy/ru/docs/reference/frame/Frame.md) · [`ExprValue`](/foldy/ru/docs/reference/frame/adapter/ExprValue.md) · [`Frame.Expr`](/foldy/ru/docs/reference/frame/Frame.Expr.md) · [`Frame.ExprPhase`](/foldy/ru/docs/reference/frame/Frame.ExprPhase.md) · [`Frame.Fields`](/foldy/ru/docs/reference/frame/Frame.Fields.md) · [`Frame.Transform`](/foldy/ru/docs/reference/frame/Frame.Transform.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/frame.ts#L215)
