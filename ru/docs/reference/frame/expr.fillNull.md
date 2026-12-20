# expr.fillNull

`@foldy/frame` · member

Подставляет совместимый литерал или выражение вместо пропуска. Ноль, `false` и пустая строка сохраняются.

```ts
import { Frame } from "@foldy/frame"
```

`expr: Frame.Expr<A, P>` · [`Frame.Expr`](/foldy/ru/docs/reference/frame/Frame.Expr.md)

```text
$.x.fillNull(-1)
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const data = Frame.fromRows([{ x: 0 }, { x: 4 }, { x: null }])
const plan = data.pipe(Frame.select($ => ({
  result: $.x.fillNull(-1),
})))

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Результат

```json
[{"result":0},{"result":4},{"result":-1}]
```

## Поведение

Локальный исполнитель вычисляет подстановку только при `null` или `undefined`. Тип результата сохраняет известные значения входа и включает тип подстановки, только если вход допускает пропуск. Подстановка тоже может вернуть `null`.

## TypeScript

```ts
<L extends Cell, const R extends Missing | CompatibleScalar<NoInfer<L>>>(this: Expr<L, P>, fallback: Operand<R, P>): Expr<Exclude<L, Missing> | ([Extract<L, Missing>] extends [never] ? never : R), P>
```

### Типы из сигнатуры

```ts
type Cell = Literal | undefined;
```

```ts
type Missing = null | undefined;
```

```ts
type CompatibleScalar<A> = [
    A
] extends [
    Missing
] ? Exclude<Literal, null> : ScalarFamily<A>;
```

```ts
type ScalarFamily<A> = A extends number ? number : A extends bigint ? bigint : A extends string ? string : A extends boolean ? boolean : never;
```

```ts
type Operand<A, P extends ExprPhase> = (A & Literal) | Expr<A, P>;
```

## См. также

- [Выражения](/foldy/ru/docs/expressions.md)

- [Можно ли загрузить каталог?](/foldy/ru/docs/examples/quality/catalog.md)
- [Привести каталог в порядок](/foldy/ru/docs/examples/frame/catalog.md)

[`Frame.Expr`](/foldy/ru/docs/reference/frame/Frame.Expr.md) · [`expr.isNull`](/foldy/ru/docs/reference/frame/expr.isNull.md) · [`Frame.requireValues`](/foldy/ru/docs/reference/frame/Frame.requireValues.md) · [`Frame.ifElse`](/foldy/ru/docs/reference/frame/Frame.ifElse.md) · [`Literal`](/foldy/ru/docs/reference/frame/adapter/Literal.md) · [`Frame.ExprPhase`](/foldy/ru/docs/reference/frame/Frame.ExprPhase.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/expr.ts#L54)
