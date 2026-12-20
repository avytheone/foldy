# expr.mul

`@foldy/frame` · member

Перемножает два числовых значения в строке или сводке.

```ts
import { Frame } from "@foldy/frame"
```

`expr: Frame.Expr<A, P>` · [`Frame.Expr`](/foldy/ru/docs/reference/frame/Frame.Expr.md)

```text
$.x.mul(3)
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const data = Frame.fromRows([{ x: 0 }, { x: 4 }, { x: null }])
const plan = data.pipe(Frame.select($ => ({
  result: $.x.mul(3),
})))

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Результат

```json
[{"result":0},{"result":12},{"result":null}]
```

## Поведение

Справа можно передать число или числовое выражение в той же фазе. Пропуск с любой стороны, включая отсутствие необязательного поля, даёт `null`. Локально по умолчанию используется binary64. Для точных промежуточных вычислений есть `Frame.withArithmetic`.

## TypeScript

```ts
<L extends Numeric, R extends Numeric>(this: Expr<L, P>, right: Operand<R, P>): Expr<number | NullIf<L | R>, P>
```

### Типы из сигнатуры

```ts
type Numeric = number | Missing;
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

- [Сколько стоит заказ?](/foldy/ru/docs/examples/frame/restock.md)
- [Разделить гонорар на семерых](/foldy/ru/docs/examples/frame/royalties.md)
- [Проверить прогноз на следующих сменах](/foldy/ru/docs/examples/stats/holdout.md)

[`Frame.Expr`](/foldy/ru/docs/reference/frame/Frame.Expr.md) · [`expr.div`](/foldy/ru/docs/reference/frame/expr.div.md) · [`Frame.weightedMean`](/foldy/ru/docs/reference/frame/Frame.weightedMean.md) · [`Frame.ExprPhase`](/foldy/ru/docs/reference/frame/Frame.ExprPhase.md) · [`Literal`](/foldy/ru/docs/reference/frame/adapter/Literal.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/expr.ts#L108)
