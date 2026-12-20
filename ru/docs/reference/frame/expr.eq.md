# expr.eq

`@foldy/frame` · member

Проверяет равенство без преобразования между строками, числами, логическими значениями и bigint.

```ts
import { Frame } from "@foldy/frame"
```

`expr: Frame.Expr<A, P>` · [`Frame.Expr`](/foldy/ru/docs/reference/frame/Frame.Expr.md)

```text
$.x.eq(4)
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const data = Frame.fromRows([{ x: 0 }, { x: 4 }, { x: null }])
const plan = data.pipe(Frame.select($ => ({
  result: $.x.eq(4),
})))

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Результат

```json
[{"result":false},{"result":true},{"result":null}]
```

## Поведение

Сравнивайте скалярные значения одного типа. Если один из операндов равен `null` или `undefined`, результат — `null`. Фильтр оставит только истинные ответы. Сравнение сохраняет фазу выражения, поэтому в сводке можно сопоставить результаты агрегатов.

Для поиска пропусков используйте `expr.isNull`. Само сравнение с `null` даёт неизвестный ответ.

## TypeScript

```ts
<L extends Cell, R extends Missing | ScalarFamily<L>>(this: Expr<L, P>, right: Operand<R, P>): Expr<boolean | NullIf<L | R>, P>
```

### Типы из сигнатуры

```ts
type Cell = Literal | undefined;
```

```ts
type Missing = null | undefined;
```

```ts
type ScalarFamily<A> = A extends number ? number : A extends bigint ? bigint : A extends string ? string : A extends boolean ? boolean : never;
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
- [Привести каталог в порядок](/foldy/ru/docs/examples/frame/catalog.md)
- [Сколько продали за ночь?](/foldy/ru/docs/examples/frame/window.md)

[`Frame.Expr`](/foldy/ru/docs/reference/frame/Frame.Expr.md) · [`expr.isNull`](/foldy/ru/docs/reference/frame/expr.isNull.md) · [`expr.isIn`](/foldy/ru/docs/reference/frame/expr.isIn.md) · [`Literal`](/foldy/ru/docs/reference/frame/adapter/Literal.md) · [`Frame.ExprPhase`](/foldy/ru/docs/reference/frame/Frame.ExprPhase.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/expr.ts#L38)
