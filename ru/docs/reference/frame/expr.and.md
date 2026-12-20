# expr.and

`@foldy/frame` · member

Соединяет условия. Достаточно одного ложного ответа, чтобы получить `false`. Два истинных дают `true`. Во всех остальных случаях получается `null`.

```ts
import { Frame } from "@foldy/frame"
```

`expr: Frame.Expr<A, P>` · [`Frame.Expr`](/foldy/ru/docs/reference/frame/Frame.Expr.md)

```text
$.x.gt(0).and($.x.lt(5))
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const data = Frame.fromRows([{ x: 0 }, { x: 4 }, { x: null }])
const plan = data.pipe(Frame.select($ => ({
  result: $.x.gt(0).and($.x.lt(5)),
})))

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Результат

```json
[{"result":false},{"result":true},{"result":null}]
```

## Поведение

Локально вычисляются оба операнда. Даже скрытое деление на ноль может завершиться ошибкой. Защитите выражение через `Frame.ifElse`. Несколько условий соединяйте цепочкой вызовов в пределах одной фазы строки или группы.

## TypeScript

```ts
<L extends Predicate, R extends Predicate>(this: Expr<L, P>, right: Operand<R, P>): Expr<boolean | NullIf<L | R>, P>
```

### Типы из сигнатуры

```ts
type Predicate = boolean | Missing;
```

```ts
type Missing = null | undefined;
```

```ts
type Operand<A, P extends ExprPhase> = (A & Literal) | Expr<A, P>;
```

```ts
type NullIf<A> = null extends A ? null : undefined extends A ? null : never;
```

## См. также

- [Выражения](/foldy/ru/docs/expressions.md)

- [Можно ли загрузить каталог?](/foldy/ru/docs/examples/quality/catalog.md)
- [Какая цена действовала на кассе?](/foldy/ru/docs/examples/quality/prices-at-sale.md)
- [На какой день пришлась поправка?](/foldy/ru/docs/examples/frame/preparation.md)

[`Frame.Expr`](/foldy/ru/docs/reference/frame/Frame.Expr.md) · [`expr.or`](/foldy/ru/docs/reference/frame/expr.or.md) · [`Frame.ifElse`](/foldy/ru/docs/reference/frame/Frame.ifElse.md) · [`Frame.ExprPhase`](/foldy/ru/docs/reference/frame/Frame.ExprPhase.md) · [`Literal`](/foldy/ru/docs/reference/frame/adapter/Literal.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/expr.ts#L80)
