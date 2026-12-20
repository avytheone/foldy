# Frame.literal

`@foldy/frame` · function

Помещает скалярную константу в проекцию, которая ожидает выражение. Тип литерала сохраняется.

```ts
import { Frame } from "@foldy/frame"
```

```text
Frame.literal("ok")
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const data = Frame.fromRows([{ x: 0 }, { x: 4 }, { x: null }])
const plan = data.pipe(Frame.select($ => ({
  result: Frame.literal("ok"),
})))

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Результат

```json
[{"result":"ok"},{"result":"ok"},{"result":"ok"}]
```

## Поведение

Допустимы числа, строки, логические значения, bigint и `null`. По умолчанию фаза — строка. В групповом контексте фаза может быть выведена как групповая. На пустом входе константа сама строк не создаёт.

## TypeScript

```ts
<const A extends Literal, P extends ExprPhase = "row">(value: A): Expr<A, P>
```

### Другие пути импорта

- `import type { literal } from "@foldy/frame/adapter"` · `typeof literal`

## См. также

- [Выражения](/foldy/ru/docs/expressions.md)

- [Что пропустили при пересчёте?](/foldy/ru/docs/examples/frame/outer-reconciliation.md)
- [Какая цена действовала на кассе?](/foldy/ru/docs/examples/quality/prices-at-sale.md)
- [Сколько стоит заказ?](/foldy/ru/docs/examples/frame/restock.md)

[`Frame.Expr`](/foldy/ru/docs/reference/frame/Frame.Expr.md) · [`Frame.select`](/foldy/ru/docs/reference/frame/Frame.select.md) · [`Frame.ifElse`](/foldy/ru/docs/reference/frame/Frame.ifElse.md) · [`Literal`](/foldy/ru/docs/reference/frame/adapter/Literal.md) · [`Frame.ExprPhase`](/foldy/ru/docs/reference/frame/Frame.ExprPhase.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/expr.ts#L174)
