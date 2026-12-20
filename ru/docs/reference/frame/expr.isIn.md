# expr.isIn

`@foldy/frame` · member

Проверяет принадлежность к заданному списку скалярных значений. План копирует список при построении выражения.

```ts
import { Frame } from "@foldy/frame"
```

`expr: Frame.Expr<A, P>` · [`Frame.Expr`](/foldy/ru/docs/reference/frame/Frame.Expr.md)

```text
$.x.isIn([0, 1])
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const data = Frame.fromRows([{ x: 0 }, { x: 4 }, { x: null }])
const plan = data.pipe(Frame.select($ => ({
  result: $.x.isIn([0, 1]),
})))

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Результат

```json
[{"result":true},{"result":false},{"result":null}]
```

## Поведение

Повторы ничего не меняют. С пустым списком любое известное значение даёт `false`, а пропуск по-прежнему даёт `null`. Пропущенный элемент массива, `null`, `undefined` или неконечное число в списке кандидатов приводят к `Frame.InvalidPlan` даже на пустом входе.

## TypeScript

```ts
<L extends Cell>(this: Expr<L, P>, values: readonly CompatibleScalar<NoInfer<L>>[]): Expr<boolean | NullIf<L>, P>
```

### Типы из сигнатуры

```ts
type Cell = Literal | undefined;
```

```ts
type CompatibleScalar<A> = [
    A
] extends [
    Missing
] ? Exclude<Literal, null> : ScalarFamily<A>;
```

```ts
type Missing = null | undefined;
```

```ts
type ScalarFamily<A> = A extends number ? number : A extends bigint ? bigint : A extends string ? string : A extends boolean ? boolean : never;
```

```ts
type NullIf<A> = null extends A ? null : undefined extends A ? null : never;
```

## См. также

- [Выражения](/foldy/ru/docs/expressions.md)

- [Привести каталог в порядок](/foldy/ru/docs/examples/frame/catalog.md)

[`Frame.Expr`](/foldy/ru/docs/reference/frame/Frame.Expr.md) · [`expr.eq`](/foldy/ru/docs/reference/frame/expr.eq.md) · [`expr.isNull`](/foldy/ru/docs/reference/frame/expr.isNull.md) · [`Frame.where`](/foldy/ru/docs/reference/frame/Frame.where.md) · [`Literal`](/foldy/ru/docs/reference/frame/adapter/Literal.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/expr.ts#L44)
