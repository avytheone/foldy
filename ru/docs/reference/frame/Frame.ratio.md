# Frame.ratio

`@foldy/frame` · function

Вычисляет отношение. При нулевом знаменателе или пропуске любого из операндов возвращает `null`.

```ts
import { Frame } from "@foldy/frame"
```

```text
Frame.ratio(Frame.literal(8), $.x)
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const data = Frame.fromRows([{ x: 0 }, { x: 4 }, { x: null }])
const plan = data.pipe(Frame.select($ => ({
  result: Frame.ratio(Frame.literal(8), $.x),
})))

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Результат

```json
[{"result":null},{"result":2},{"result":null}]
```

## Поведение

Числитель должен быть выражением. В знаменателе допустимо число или выражение той же фазы. Тип всегда включает `null`. Для отношения сумм разделите итоги в сводке. Среднее по отношениям отдельных строк даст каждому известному отношению одинаковый вес.

## TypeScript

```ts
<P extends ExprPhase>(numerator: Expr<Numeric, P>, denominator: Operand<Numeric, NoInfer<P>>): Expr<number | null, P>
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

### Другие пути импорта

- `import type { ratio } from "@foldy/frame/adapter"` · `typeof ratio`

## См. также

- [Выражения](/foldy/ru/docs/expressions.md)

- [Какая доля продаж у участников клуба?](/foldy/ru/docs/examples/frame/groups.md)

[`Frame.Expr`](/foldy/ru/docs/reference/frame/Frame.Expr.md) · [`expr.div`](/foldy/ru/docs/reference/frame/expr.div.md) · [`Frame.sum`](/foldy/ru/docs/reference/frame/Frame.sum.md) · [`Frame.share`](/foldy/ru/docs/reference/frame/Frame.share.md) · [`Frame.ExprPhase`](/foldy/ru/docs/reference/frame/Frame.ExprPhase.md) · [`Literal`](/foldy/ru/docs/reference/frame/adapter/Literal.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/expr.ts#L193)
