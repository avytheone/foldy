# Frame.ifElse

`@foldy/frame` · function

Выбирает первую ветвь при истинном условии. Ложь и пропуск ведут во вторую ветвь.

```ts
import { Frame } from "@foldy/frame"
```

```text
Frame.ifElse($.x.gt(0), "up", "other")
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const data = Frame.fromRows([{ x: 0 }, { x: 4 }, { x: null }])
const plan = data.pipe(Frame.select($ => ({
  result: Frame.ifElse($.x.gt(0), "up", "other"),
})))

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Результат

```json
[{"result":"other"},{"result":"up"},{"result":"other"}]
```

## Поведение

Ветви принимают литералы или выражения в фазе условия. TypeScript выводит объединение типов обеих ветвей. Локально для строки вычисляется только выбранная ветвь, что позволяет защитить логарифм. Обе ветви должны пройти проверку плана. В Polars также нужны совместимые физические типы.

## TypeScript

```ts
<P extends ExprPhase, const T, const F>(when: Expr<Predicate, P>, then: T & Operand<Cell, NoInfer<P>>, otherwise: F & Operand<Cell, NoInfer<P>>): Expr<ExprValue<T> | ExprValue<F>, P>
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
type Cell = Literal | undefined;
```

### Другие пути импорта

- `import type { ifElse } from "@foldy/frame/adapter"` · `typeof ifElse`

## См. также

- [Выражения](/foldy/ru/docs/expressions.md)

- [Можно ли загрузить каталог?](/foldy/ru/docs/examples/quality/catalog.md)
- [Какая цена действовала на кассе?](/foldy/ru/docs/examples/quality/prices-at-sale.md)
- [Пригласить посетителя послушать пластинку](/foldy/ru/docs/examples/stats/invitations.md)

[`Frame.Expr`](/foldy/ru/docs/reference/frame/Frame.Expr.md) · [`expr.fillNull`](/foldy/ru/docs/reference/frame/expr.fillNull.md) · [`expr.and`](/foldy/ru/docs/reference/frame/expr.and.md) · [`expr.log`](/foldy/ru/docs/reference/frame/expr.log.md) · [`Frame.ExprPhase`](/foldy/ru/docs/reference/frame/Frame.ExprPhase.md) · [`Literal`](/foldy/ru/docs/reference/frame/adapter/Literal.md) · [`ExprValue`](/foldy/ru/docs/reference/frame/adapter/ExprValue.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/expr.ts#L179)
