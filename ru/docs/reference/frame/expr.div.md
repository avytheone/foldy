# expr.div

`@foldy/frame` · member

Делит значение на аргумент. Выберите деление, если нулевой знаменатель означает ошибку данных.

```ts
import { Frame } from "@foldy/frame"
```

`expr: Frame.Expr<A, P>` · [`Frame.Expr`](/foldy/ru/docs/reference/frame/Frame.Expr.md)

```text
$.x.div(2)
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const data = Frame.fromRows([{ x: 0 }, { x: 4 }, { x: null }])
const plan = data.pipe(Frame.select($ => ({
  result: $.x.div(2),
})))

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Результат

```json
[{"result":0},{"result":2},{"result":null}]
```

## Поведение

Справа можно передать число или числовое выражение в той же фазе. Пропуск с любой стороны, включая отсутствие необязательного поля, даёт `null`. Локально по умолчанию используется binary64. Для точных промежуточных вычислений есть `Frame.withArithmetic`.

При известном числителе деление на ноль локально приводит к `Frame.DataViolation` с правилом `division-by-zero`. Для обычной проекции Polars нужен постоянный ненулевой делитель. Если делитель переменный и допустим пропуск, используйте `Frame.ratio`.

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

## Диагностика

- [`division-by-zero`](/foldy/ru/docs/troubleshooting/#division-by-zero) — Делитель равен нулю. Используйте `Frame.ratio`, если ожидаете пропуск, либо отклоните наблюдение.

## См. также

- [Выражения](/foldy/ru/docs/expressions.md)

- [Разделить гонорар на семерых](/foldy/ru/docs/examples/frame/royalties.md)
- [Оставить время следующему посетителю](/foldy/ru/docs/examples/stats/listening-time.md)

[`Frame.Expr`](/foldy/ru/docs/reference/frame/Frame.Expr.md) · [`Frame.ratio`](/foldy/ru/docs/reference/frame/Frame.ratio.md) · [`Frame.DataViolation`](/foldy/ru/docs/reference/frame/Frame.DataViolation.md) · [`Frame.ExprPhase`](/foldy/ru/docs/reference/frame/Frame.ExprPhase.md) · [`Literal`](/foldy/ru/docs/reference/frame/adapter/Literal.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/expr.ts#L114)
